import { Router, Response } from 'express';
import { z } from 'zod';
import { UserRole } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { authenticate, AuthRequest, requireRoles } from '../middleware/auth.js';
import { autoCoding, voiceToText, smartBilling, isModuleActive, drugInteraction, fraudDetection, whatsappReminder } from '../services/smartModules.js';

const router = Router();
router.use(authenticate);

router.post('/', requireRoles(UserRole.DOCTOR, UserRole.NURSE), async (req: AuthRequest, res: Response) => {
  const schema = z.object({ appointmentId: z.string().uuid() });
  try {
    const { appointmentId } = schema.parse(req.body);
    const appointment = await prisma.appointment.findUnique({ where: { id: appointmentId } });
    if (!appointment) return res.status(404).json({ errors: [{ message: 'Appointment not found' }] });

    const encounter = await prisma.encounter.create({
      data: {
        appointmentId,
        doctorId: req.user!.role === UserRole.DOCTOR ? req.user!.userId : appointment.doctorId!,
      },
      include: { appointment: { include: { patient: true } } },
    });

    await prisma.appointment.update({
      where: { id: appointmentId },
      data: { status: 'IN_PROGRESS' },
    });

    res.status(201).json({ data: encounter });
  } catch (err) {
    if (err instanceof z.ZodError) return res.status(400).json({ errors: err.errors });
    res.status(500).json({ errors: [{ message: 'Failed to start encounter' }] });
  }
});

router.get('/:id', async (req: AuthRequest, res: Response) => {
  const encounter = await prisma.encounter.findUnique({
    where: { id: req.params.id },
    include: {
      appointment: { include: { patient: true, department: true } },
      vitals: true,
      notes: true,
      coding: true,
      prescriptions: true,
      labOrders: true,
      invoices: { include: { payments: true } },
      doctor: true,
    },
  });
  if (!encounter) return res.status(404).json({ errors: [{ message: 'Encounter not found' }] });
  res.json({ data: encounter });
});

router.post('/:id/vitals', requireRoles(UserRole.NURSE, UserRole.DOCTOR), async (req: AuthRequest, res: Response) => {
  const schema = z.object({
    bloodPressure: z.string().optional(),
    heartRate: z.number().optional(),
    temperature: z.number().optional(),
    spO2: z.number().optional(),
    weight: z.number().optional(),
    height: z.number().optional(),
    notes: z.string().optional(),
    chiefComplaint: z.string().optional(),
  });
  try {
    const body = schema.parse(req.body);
    const vitals = await prisma.vitalSign.create({
      data: { encounterId: req.params.id, ...body },
    });
    if (body.chiefComplaint) {
      await prisma.encounter.update({
        where: { id: req.params.id },
        data: { chiefComplaint: body.chiefComplaint },
      });
    }
    res.status(201).json({ data: vitals });
  } catch (err) {
    if (err instanceof z.ZodError) return res.status(400).json({ errors: err.errors });
    res.status(500).json({ errors: [{ message: 'Failed to record vitals' }] });
  }
});

router.post('/:id/notes', requireRoles(UserRole.DOCTOR, UserRole.NURSE), async (req: AuthRequest, res: Response) => {
  const schema = z.object({
    content: z.string().min(1),
    source: z.string().default('manual'),
  });
  try {
    const body = schema.parse(req.body);
    const note = await prisma.clinicalNote.create({
      data: { encounterId: req.params.id, content: body.content, source: body.source },
    });
    res.status(201).json({ data: note });
  } catch (err) {
    if (err instanceof z.ZodError) return res.status(400).json({ errors: err.errors });
    res.status(500).json({ errors: [{ message: 'Failed to save note' }] });
  }
});

router.post('/:id/notes/voice', requireRoles(UserRole.DOCTOR), async (req: AuthRequest, res: Response) => {
  const schema = z.object({ transcript: z.string().optional(), audioHint: z.string().optional() });
  try {
    const body = schema.parse(req.body);
    const moduleActive = await prisma.smartModule.findFirst({
      where: { organizationId: req.user!.organizationId, moduleId: 'voice-notes-v1', status: 'ACTIVE' },
    });
    const content = moduleActive
      ? await voiceToText.generateNote(body.transcript || body.audioHint || '')
      : body.transcript || 'Voice note recorded (module inactive)';

    const note = await prisma.clinicalNote.create({
      data: { encounterId: req.params.id, content, source: 'voice' },
    });
    res.status(201).json({ data: note });
  } catch (err) {
    if (err instanceof z.ZodError) return res.status(400).json({ errors: err.errors });
    res.status(500).json({ errors: [{ message: 'Voice note failed' }] });
  }
});

router.post('/:id/coding/suggest', requireRoles(UserRole.DOCTOR), async (req: AuthRequest, res: Response) => {
  const encounter = await prisma.encounter.findUnique({
    where: { id: req.params.id },
    include: { notes: true },
  });
  if (!encounter) return res.status(404).json({ errors: [{ message: 'Encounter not found' }] });

  const noteText = encounter.notes.map((n) => n.content).join('\n') || encounter.chiefComplaint || '';
  const suggestions = await autoCoding.suggestCodes(noteText);

  const saved = await Promise.all(
    suggestions.map((s) =>
      prisma.codingSuggestion.create({
        data: { encounterId: req.params.id, system: s.system, code: s.code, description: s.description, confidence: s.confidence },
      })
    )
  );
  res.json({ data: saved });
});

router.post('/:id/prescriptions', requireRoles(UserRole.DOCTOR), async (req: AuthRequest, res: Response) => {
  const schema = z.object({
    medication: z.string(),
    dosage: z.string(),
    frequency: z.string(),
    duration: z.string().optional(),
    notes: z.string().optional(),
  });
  try {
    const body = schema.parse(req.body);
    const rx = await prisma.prescription.create({
      data: { encounterId: req.params.id, ...body },
    });

    if (await isModuleActive(req.user!.organizationId, 'drug-interaction-v1')) {
      const encounter = await prisma.encounter.findUnique({
        where: { id: req.params.id },
        include: { appointment: { include: { patient: true } }, prescriptions: true },
      });
      const meds = [...(encounter?.prescriptions.map((p) => p.medication) || []), body.medication];
      const check = drugInteraction.check(meds, encounter?.appointment.patient.allergies || undefined);
      if (!check.safe) {
        await prisma.smartAlert.create({
          data: {
            organizationId: req.user!.organizationId,
            type: 'drug_interaction',
            severity: 'high',
            title: 'Drug Interaction on Prescription',
            details: JSON.stringify(check),
            resourceId: req.params.id,
          },
        });
      }
      return res.status(201).json({ data: { prescription: rx, drugCheck: check } });
    }

    res.status(201).json({ data: rx });
  } catch (err) {
    if (err instanceof z.ZodError) return res.status(400).json({ errors: err.errors });
    res.status(500).json({ errors: [{ message: 'Failed to create prescription' }] });
  }
});

router.post('/:id/sign', requireRoles(UserRole.DOCTOR), async (req: AuthRequest, res: Response) => {
  const encounter = await prisma.encounter.update({
    where: { id: req.params.id },
    data: { status: 'SIGNED', signedAt: new Date() },
  });
  await prisma.appointment.update({
    where: { id: encounter.appointmentId },
    data: { status: 'COMPLETED' },
  });
  res.json({ data: encounter });
});

router.post('/:id/lab-orders', requireRoles(UserRole.DOCTOR), async (req: AuthRequest, res: Response) => {
  const schema = z.object({
    testName: z.string(),
    testCode: z.string().optional(),
    priority: z.string().default('routine'),
  });
  try {
    const body = schema.parse(req.body);
    const order = await prisma.labOrder.create({
      data: { encounterId: req.params.id, ...body },
    });
    res.status(201).json({ data: order });
  } catch (err) {
    if (err instanceof z.ZodError) return res.status(400).json({ errors: err.errors });
    res.status(500).json({ errors: [{ message: 'Failed to create lab order' }] });
  }
});

router.post('/:id/invoice', requireRoles(UserRole.RECEPTIONIST, UserRole.ADMIN), async (req: AuthRequest, res: Response) => {
  const schema = z.object({
    subtotal: z.number(),
    tax: z.number().default(0),
    discount: z.number().default(0),
    insuranceId: z.string().optional(),
  });
  try {
    const body = schema.parse(req.body);
    const total = body.subtotal + body.tax - body.discount;

    let eligibilityJson: string | undefined;
    const moduleActive = await prisma.smartModule.findFirst({
      where: { organizationId: req.user!.organizationId, moduleId: 'billing-smart-v1', status: 'ACTIVE' },
    });
    if (moduleActive && body.insuranceId) {
      const eligibility = await smartBilling.checkEligibility(body.insuranceId);
      eligibilityJson = JSON.stringify(eligibility);
    }

    const invoice = await prisma.invoice.create({
      data: {
        encounterId: req.params.id,
        subtotal: body.subtotal,
        tax: body.tax,
        discount: body.discount,
        total,
        eligibilityJson,
      },
    });

    let fraudCheck;
    if (await isModuleActive(req.user!.organizationId, 'fraud-detection-v1')) {
      fraudCheck = await fraudDetection.checkInvoice(req.user!.organizationId, req.params.id, total);
      if (fraudCheck.suspicious) {
        for (const alert of fraudCheck.alerts) {
          await prisma.smartAlert.create({
            data: {
              organizationId: req.user!.organizationId,
              clinicId: req.user!.clinicId,
              type: 'fraud',
              severity: alert.severity,
              title: alert.message,
              details: JSON.stringify(alert),
              resourceId: invoice.id,
            },
          });
        }
      }
    }

    res.status(201).json({ data: { invoice, fraudCheck } });
  } catch (err) {
    if (err instanceof z.ZodError) return res.status(400).json({ errors: err.errors });
    res.status(500).json({ errors: [{ message: 'Failed to create invoice' }] });
  }
});

export default router;
