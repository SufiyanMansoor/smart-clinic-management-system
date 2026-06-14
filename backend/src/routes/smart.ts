import { Router, Response } from 'express';
import { z } from 'zod';
import { UserRole } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { authenticate, AuthRequest, requireRoles } from '../middleware/auth.js';
import {
  isModuleActive,
  aiTriage,
  drugInteraction,
  teleconsultRecording,
  chronicDiseasePredictor,
  whatsappReminder,
  radiologyAI,
  revenueForecast,
  multilangChatbot,
  vaccinationTracker,
  fraudDetection,
} from '../services/smartModules.js';

const router = Router();
router.use(authenticate);

router.get('/features', async (req: AuthRequest, res: Response) => {
  const modules = await prisma.smartModule.findMany({
    where: { organizationId: req.user!.organizationId, status: 'ACTIVE' },
    orderBy: { name: 'asc' },
  });
  res.json({
    data: modules.map((m) => ({
      id: m.moduleId,
      name: m.name,
      version: m.version,
      manifest: JSON.parse(m.manifestJson),
    })),
  });
});

router.post('/triage', requireRoles(UserRole.NURSE, UserRole.RECEPTIONIST, UserRole.DOCTOR, UserRole.ADMIN), async (req: AuthRequest, res: Response) => {
  const schema = z.object({
    chiefComplaint: z.string(),
    vitals: z.record(z.unknown()).optional(),
    age: z.number().optional(),
    appointmentId: z.string().uuid().optional(),
    patientId: z.string().uuid().optional(),
  });
  try {
    if (!(await isModuleActive(req.user!.organizationId, 'ai-triage-v1'))) {
      return res.status(400).json({ errors: [{ message: 'AI Triage module not active' }] });
    }
    const body = schema.parse(req.body);
    const result = aiTriage.assess(body);

    if (body.appointmentId) {
      await prisma.appointment.update({
        where: { id: body.appointmentId },
        data: { moduleMetadata: JSON.stringify({ triage: result }) },
      });
    }

    const alert = await prisma.smartAlert.create({
      data: {
        organizationId: req.user!.organizationId,
        clinicId: req.user!.clinicId,
        type: 'triage',
        severity: result.urgency === 'emergency' ? 'critical' : result.urgency === 'urgent' ? 'high' : 'low',
        title: `Triage: ${result.urgency.toUpperCase()}`,
        details: JSON.stringify(result),
        resourceId: body.appointmentId || body.patientId,
      },
    });

    res.json({ data: { ...result, alertId: alert.id } });
  } catch (err) {
    if (err instanceof z.ZodError) return res.status(400).json({ errors: err.errors });
    res.status(500).json({ errors: [{ message: 'Triage failed' }] });
  }
});

router.post('/drug-interaction', requireRoles(UserRole.DOCTOR, UserRole.NURSE, UserRole.ADMIN), async (req: AuthRequest, res: Response) => {
  const schema = z.object({ medications: z.array(z.string()), allergies: z.string().optional(), encounterId: z.string().uuid().optional() });
  try {
    if (!(await isModuleActive(req.user!.organizationId, 'drug-interaction-v1'))) {
      return res.status(400).json({ errors: [{ message: 'Drug Interaction module not active' }] });
    }
    const body = schema.parse(req.body);
    const result = drugInteraction.check(body.medications, body.allergies);

    if (result.warnings.length > 0) {
      await prisma.smartAlert.create({
        data: {
          organizationId: req.user!.organizationId,
          clinicId: req.user!.clinicId,
          type: 'drug_interaction',
          severity: result.warnings.some((w) => w.severity === 'critical') ? 'critical' : 'high',
          title: 'Drug Interaction Warning',
          details: JSON.stringify(result),
          resourceId: body.encounterId,
        },
      });
    }
    res.json({ data: result });
  } catch (err) {
    if (err instanceof z.ZodError) return res.status(400).json({ errors: err.errors });
    res.status(500).json({ errors: [{ message: 'Drug check failed' }] });
  }
});

router.post('/teleconsult/start', requireRoles(UserRole.DOCTOR, UserRole.RECEPTIONIST), async (req: AuthRequest, res: Response) => {
  const schema = z.object({ appointmentId: z.string().uuid(), consentGiven: z.boolean() });
  try {
    if (!(await isModuleActive(req.user!.organizationId, 'teleconsult-recording-v1'))) {
      return res.status(400).json({ errors: [{ message: 'Teleconsult module not active' }] });
    }
    const { appointmentId, consentGiven } = schema.parse(req.body);
    if (!consentGiven) return res.status(400).json({ errors: [{ message: 'Patient consent required' }] });

    const session = await prisma.teleconsultSession.upsert({
      where: { appointmentId },
      create: { appointmentId, consentGiven, status: 'active', startedAt: new Date() },
      update: { status: 'active', startedAt: new Date(), consentGiven },
    });
    res.json({ data: { ...session, roomUrl: `https://tele.healthfirst.local/room/${appointmentId.slice(0, 8)}` } });
  } catch (err) {
    if (err instanceof z.ZodError) return res.status(400).json({ errors: err.errors });
    res.status(500).json({ errors: [{ message: 'Teleconsult start failed' }] });
  }
});

router.post('/teleconsult/end', requireRoles(UserRole.DOCTOR), async (req: AuthRequest, res: Response) => {
  const schema = z.object({ appointmentId: z.string().uuid(), notes: z.string().optional() });
  try {
    const { appointmentId, notes } = schema.parse(req.body);
    const transcript = teleconsultRecording.generateTranscript(notes || '');
    const session = await prisma.teleconsultSession.update({
      where: { appointmentId },
      data: { status: 'completed', endedAt: new Date(), transcript, recordingUrl: `/recordings/${appointmentId}.webm` },
    });
    res.json({ data: session });
  } catch (err) {
    if (err instanceof z.ZodError) return res.status(400).json({ errors: err.errors });
    res.status(500).json({ errors: [{ message: 'Teleconsult end failed' }] });
  }
});

router.post('/chronic-risk', requireRoles(UserRole.DOCTOR, UserRole.ADMIN), async (req: AuthRequest, res: Response) => {
  const schema = z.object({ patientId: z.string().uuid(), history: z.string().optional() });
  try {
    if (!(await isModuleActive(req.user!.organizationId, 'chronic-disease-v1'))) {
      return res.status(400).json({ errors: [{ message: 'Chronic Disease module not active' }] });
    }
    const { patientId, history } = schema.parse(req.body);
    const patient = await prisma.patient.findUnique({ where: { id: patientId } });
    if (!patient) return res.status(404).json({ errors: [{ message: 'Patient not found' }] });
    const result = chronicDiseasePredictor.predict(patient, {}, history);
    res.json({ data: result });
  } catch (err) {
    if (err instanceof z.ZodError) return res.status(400).json({ errors: err.errors });
    res.status(500).json({ errors: [{ message: 'Risk prediction failed' }] });
  }
});

router.post('/reminders', requireRoles(UserRole.RECEPTIONIST, UserRole.ADMIN), async (req: AuthRequest, res: Response) => {
  const schema = z.object({ appointmentId: z.string().uuid(), channel: z.enum(['sms', 'whatsapp', 'email']).default('whatsapp') });
  try {
    if (!(await isModuleActive(req.user!.organizationId, 'whatsapp-reminder-v1'))) {
      return res.status(400).json({ errors: [{ message: 'Reminder module not active' }] });
    }
    const { appointmentId, channel } = schema.parse(req.body);
    const apt = await prisma.appointment.findUnique({ where: { id: appointmentId }, include: { patient: true } });
    if (!apt) return res.status(404).json({ errors: [{ message: 'Appointment not found' }] });

    const message = whatsappReminder.buildMessage(
      `${apt.patient.firstName} ${apt.patient.lastName}`,
      apt.scheduledAt,
      apt.type,
      apt.patient.preferredLocale
    );

    const notification = await prisma.smartNotification.create({
      data: {
        organizationId: req.user!.organizationId,
        patientId: apt.patientId,
        appointmentId,
        channel,
        type: 'appointment_reminder',
        message,
        status: 'sent',
        scheduledAt: new Date(),
        sentAt: new Date(),
      },
    });
    res.status(201).json({ data: { notification, preview: message } });
  } catch (err) {
    if (err instanceof z.ZodError) return res.status(400).json({ errors: err.errors });
    res.status(500).json({ errors: [{ message: 'Reminder failed' }] });
  }
});

router.get('/reminders', requireRoles(UserRole.RECEPTIONIST, UserRole.ADMIN), async (req: AuthRequest, res: Response) => {
  const notifications = await prisma.smartNotification.findMany({
    orderBy: { createdAt: 'desc' },
    take: 50,
    include: { patient: true },
  });
  res.json({ data: notifications });
});

router.post('/radiology/analyze', requireRoles(UserRole.LAB_TECH, UserRole.DOCTOR, UserRole.ADMIN), async (req: AuthRequest, res: Response) => {
  const schema = z.object({ testName: z.string(), resultJson: z.string().optional(), labOrderId: z.string().uuid().optional() });
  try {
    if (!(await isModuleActive(req.user!.organizationId, 'radiology-ai-v1'))) {
      return res.status(400).json({ errors: [{ message: 'Radiology AI module not active' }] });
    }
    const body = schema.parse(req.body);
    const result = radiologyAI.analyzeImaging(body.testName, body.resultJson);

    if (result.findings.some((f) => f.flag)) {
      await prisma.smartAlert.create({
        data: {
          organizationId: req.user!.organizationId,
          clinicId: req.user!.clinicId,
          type: 'radiology',
          severity: 'high',
          title: 'Radiology AI Alert',
          details: JSON.stringify(result),
          resourceId: body.labOrderId,
        },
      });
    }
    res.json({ data: result });
  } catch (err) {
    if (err instanceof z.ZodError) return res.status(400).json({ errors: err.errors });
    res.status(500).json({ errors: [{ message: 'Radiology analysis failed' }] });
  }
});

router.get('/revenue-forecast', requireRoles(UserRole.ADMIN), async (req: AuthRequest, res: Response) => {
  try {
    if (!(await isModuleActive(req.user!.organizationId, 'revenue-forecast-v1'))) {
      return res.status(400).json({ errors: [{ message: 'Revenue Forecast module not active' }] });
    }
    const result = await revenueForecast.forecast(req.user!.organizationId, req.user!.clinicId);
    res.json({ data: result });
  } catch {
    res.status(500).json({ errors: [{ message: 'Forecast failed' }] });
  }
});

router.post('/chatbot', async (req: AuthRequest, res: Response) => {
  const schema = z.object({ message: z.string(), language: z.string().default('en'), patientId: z.string().uuid().optional() });
  try {
    if (!(await isModuleActive(req.user!.organizationId, 'multilang-chatbot-v1'))) {
      return res.status(400).json({ errors: [{ message: 'Chatbot module not active' }] });
    }
    const body = schema.parse(req.body);
    const result = multilangChatbot.respond(body.message, body.language);

    const chat = await prisma.chatMessage.create({
      data: {
        patientId: body.patientId,
        sender: 'patient',
        message: body.message,
        language: body.language,
        response: result.response,
        intent: result.intent,
      },
    });
    res.json({ data: { ...result, messageId: chat.id } });
  } catch (err) {
    if (err instanceof z.ZodError) return res.status(400).json({ errors: err.errors });
    res.status(500).json({ errors: [{ message: 'Chatbot failed' }] });
  }
});

router.get('/chatbot/history', async (req: AuthRequest, res: Response) => {
  const messages = await prisma.chatMessage.findMany({ orderBy: { createdAt: 'desc' }, take: 30 });
  res.json({ data: messages.reverse() });
});

router.post('/vaccinations/schedule', requireRoles(UserRole.DOCTOR, UserRole.NURSE, UserRole.ADMIN), async (req: AuthRequest, res: Response) => {
  const schema = z.object({ patientId: z.string().uuid() });
  try {
    if (!(await isModuleActive(req.user!.organizationId, 'vaccination-tracker-v1'))) {
      return res.status(400).json({ errors: [{ message: 'Vaccination module not active' }] });
    }
    const { patientId } = schema.parse(req.body);
    const patient = await prisma.patient.findUnique({ where: { id: patientId } });
    if (!patient?.dateOfBirth) return res.status(400).json({ errors: [{ message: 'Patient date of birth required' }] });

    const schedule = vaccinationTracker.generateSchedule(patient.dateOfBirth);
    const records = await Promise.all(
      schedule.map((s) =>
        prisma.vaccinationRecord.create({
          data: { patientId, vaccineName: s.vaccineName, doseNumber: s.doseNumber, dueDate: new Date(s.dueDate), status: s.status },
        })
      )
    );
    res.status(201).json({ data: records });
  } catch (err) {
    if (err instanceof z.ZodError) return res.status(400).json({ errors: err.errors });
    res.status(500).json({ errors: [{ message: 'Vaccination schedule failed' }] });
  }
});

router.get('/vaccinations', async (req: AuthRequest, res: Response) => {
  const patientId = req.query.patientId as string;
  const where = patientId ? { patientId } : {};
  const records = await prisma.vaccinationRecord.findMany({ where, orderBy: { dueDate: 'asc' }, include: { patient: true } });
  res.json({ data: records });
});

router.patch('/vaccinations/:id/given', requireRoles(UserRole.NURSE, UserRole.DOCTOR, UserRole.ADMIN), async (req: AuthRequest, res: Response) => {
  const record = await prisma.vaccinationRecord.update({
    where: { id: req.params.id },
    data: { status: 'given', givenDate: new Date() },
  });
  res.json({ data: record });
});

router.post('/fraud-check', requireRoles(UserRole.ADMIN, UserRole.RECEPTIONIST), async (req: AuthRequest, res: Response) => {
  const schema = z.object({ encounterId: z.string().uuid(), amount: z.number() });
  try {
    if (!(await isModuleActive(req.user!.organizationId, 'fraud-detection-v1'))) {
      return res.status(400).json({ errors: [{ message: 'Fraud Detection module not active' }] });
    }
    const body = schema.parse(req.body);
    const result = await fraudDetection.checkInvoice(req.user!.organizationId, body.encounterId, body.amount);

    for (const alert of result.alerts) {
      await prisma.smartAlert.create({
        data: {
          organizationId: req.user!.organizationId,
          clinicId: req.user!.clinicId,
          type: 'fraud',
          severity: alert.severity,
          title: alert.message,
          details: JSON.stringify(alert),
          resourceId: body.encounterId,
        },
      });
    }
    res.json({ data: result });
  } catch (err) {
    if (err instanceof z.ZodError) return res.status(400).json({ errors: err.errors });
    res.status(500).json({ errors: [{ message: 'Fraud check failed' }] });
  }
});

router.get('/alerts', async (req: AuthRequest, res: Response) => {
  const alerts = await prisma.smartAlert.findMany({
    where: { organizationId: req.user!.organizationId, acknowledged: false },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });
  res.json({ data: alerts });
});

router.patch('/alerts/:id/acknowledge', async (req: AuthRequest, res: Response) => {
  const alert = await prisma.smartAlert.update({
    where: { id: req.params.id },
    data: { acknowledged: true },
  });
  res.json({ data: alert });
});

export default router;
