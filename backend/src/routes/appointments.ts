import { Router, Response } from 'express';
import { z } from 'zod';
import { AppointmentStatus, AppointmentType, UserRole } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { authenticate, AuthRequest, requireRoles } from '../middleware/auth.js';
import { smartScheduling, isModuleActive, whatsappReminder } from '../services/smartModules.js';

const router = Router();
router.use(authenticate);

router.get('/slots', async (req: AuthRequest, res: Response) => {
  const clinicId = (req.query.clinicId as string) || req.user!.clinicId!;
  const doctorId = req.query.doctorId as string;
  const date = req.query.date as string;
  const type = (req.query.type as AppointmentType) || 'ONLINE';

  if (!doctorId || !date) {
    return res.status(400).json({ errors: [{ message: 'doctorId and date required' }] });
  }

  const dayStart = new Date(date);
  dayStart.setHours(9, 0, 0, 0);
  const dayEnd = new Date(date);
  dayEnd.setHours(17, 0, 0, 0);

  const existing = await prisma.appointment.findMany({
    where: {
      doctorId,
      clinicId,
      scheduledAt: { gte: dayStart, lt: dayEnd },
      status: { notIn: ['CANCELLED', 'NO_SHOW'] },
    },
  });

  const slots: { time: string; available: boolean }[] = [];
  for (let h = 9; h < 17; h++) {
    for (const m of [0, 30]) {
      const slotTime = new Date(dayStart);
      slotTime.setHours(h, m, 0, 0);
      const taken = existing.some(
        (a) => Math.abs(a.scheduledAt.getTime() - slotTime.getTime()) < 30 * 60000
      );
      slots.push({
        time: slotTime.toISOString(),
        available: !taken,
      });
    }
  }

  res.json({ data: { slots, type } });
});

router.post('/suggest-slots', async (req: AuthRequest, res: Response) => {
  const schema = z.object({
    patientId: z.string().uuid(),
    doctorId: z.string().uuid(),
    date: z.string(),
  });
  try {
    const { patientId, doctorId, date } = schema.parse(req.body);
    const suggestions = await smartScheduling.suggestSlots(patientId, doctorId, date);
    res.json({ data: suggestions });
  } catch (err) {
    if (err instanceof z.ZodError) return res.status(400).json({ errors: err.errors });
    res.status(500).json({ errors: [{ message: 'Scheduling failed' }] });
  }
});

router.get('/', async (req: AuthRequest, res: Response) => {
  const clinicId = (req.query.clinicId as string) || req.user!.clinicId!;
  const date = req.query.date as string;
  const status = req.query.status as AppointmentStatus | undefined;

  const where: Record<string, unknown> = { clinicId, organizationId: req.user!.organizationId };
  if (status) where.status = status;
  if (date) {
    const dayStart = new Date(date);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(date);
    dayEnd.setHours(23, 59, 59, 999);
    where.scheduledAt = { gte: dayStart, lte: dayEnd };
  }

  if (req.user!.role === UserRole.DOCTOR) {
    where.doctorId = req.user!.userId;
  }

  const appointments = await prisma.appointment.findMany({
    where,
    include: {
      patient: true,
      doctor: true,
      department: true,
      encounter: { include: { vitals: true } },
    },
    orderBy: { scheduledAt: 'asc' },
  });
  res.json({ data: appointments });
});

router.post('/', requireRoles(UserRole.RECEPTIONIST, UserRole.ADMIN, UserRole.DOCTOR, UserRole.NURSE), async (req: AuthRequest, res: Response) => {
  const schema = z.object({
    patientId: z.string().uuid(),
    doctorId: z.string().uuid().optional(),
    departmentId: z.string().uuid(),
    clinicId: z.string().uuid().optional(),
    type: z.enum(['ONLINE', 'WALK_IN', 'TELECONSULTATION']),
    scheduledAt: z.string(),
    durationMinutes: z.number().default(30),
    reason: z.string().optional(),
  });
  try {
    const body = schema.parse(req.body);
    const clinicId = body.clinicId || req.user!.clinicId!;

    let noShowRiskScore: number | undefined;
    const moduleActive = await prisma.smartModule.findFirst({
      where: { organizationId: req.user!.organizationId, moduleId: 'smart-scheduling-v1', status: 'ACTIVE' },
    });
    if (moduleActive) {
      noShowRiskScore = await smartScheduling.predictNoShow(body.patientId);
    }

    let queueNumber: number | undefined;
    if (body.type === 'WALK_IN') {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const count = await prisma.appointment.count({
        where: { clinicId, type: 'WALK_IN', createdAt: { gte: today } },
      });
      queueNumber = count + 1;
    }

    const appointment = await prisma.appointment.create({
      data: {
        organizationId: req.user!.organizationId,
        clinicId,
        departmentId: body.departmentId,
        patientId: body.patientId,
        doctorId: body.doctorId,
        type: body.type as AppointmentType,
        status: body.type === 'WALK_IN' ? 'CONFIRMED' : 'SCHEDULED',
        scheduledAt: new Date(body.scheduledAt),
        durationMinutes: body.durationMinutes,
        reason: body.reason,
        noShowRiskScore,
        queueNumber,
      },
      include: { patient: true, doctor: true, department: true },
    });

    if (await isModuleActive(req.user!.organizationId, 'whatsapp-reminder-v1')) {
      const msg = whatsappReminder.buildMessage(
        `${appointment.patient.firstName} ${appointment.patient.lastName}`,
        appointment.scheduledAt,
        appointment.type,
        appointment.patient.preferredLocale
      );
      await prisma.smartNotification.create({
        data: {
          organizationId: req.user!.organizationId,
          patientId: appointment.patientId,
          appointmentId: appointment.id,
          channel: 'whatsapp',
          type: 'appointment_reminder',
          message: msg,
          status: 'sent',
          scheduledAt: appointment.scheduledAt,
          sentAt: new Date(),
        },
      });
    }

    res.status(201).json({ data: appointment });
  } catch (err) {
    if (err instanceof z.ZodError) return res.status(400).json({ errors: err.errors });
    console.error(err);
    res.status(500).json({ errors: [{ message: 'Failed to create appointment' }] });
  }
});

router.post('/:id/check-in', requireRoles(UserRole.RECEPTIONIST, UserRole.ADMIN), async (req: AuthRequest, res: Response) => {
  const appointment = await prisma.appointment.update({
    where: { id: req.params.id },
    data: { status: 'CHECKED_IN' },
    include: { patient: true, doctor: true },
  });
  res.json({ data: appointment });
});

router.patch('/:id/reschedule', async (req: AuthRequest, res: Response) => {
  const { scheduledAt } = req.body;
  const appointment = await prisma.appointment.update({
    where: { id: req.params.id },
    data: { scheduledAt: new Date(scheduledAt), status: 'CONFIRMED' },
    include: { patient: true },
  });
  res.json({ data: appointment });
});

router.delete('/:id', async (req: AuthRequest, res: Response) => {
  const appointment = await prisma.appointment.update({
    where: { id: req.params.id },
    data: { status: 'CANCELLED' },
  });
  res.json({ data: appointment });
});

export default router;
