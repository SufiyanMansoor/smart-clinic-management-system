import { Router, Response } from 'express';
import { z } from 'zod';
import { UserRole } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { authenticate, AuthRequest, requireRoles } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);

router.get('/search', async (req: AuthRequest, res: Response) => {
  const q = (req.query.q as string) || '';
  if (!q) return res.json({ data: [] });

  const patients = await prisma.patient.findMany({
    where: {
      organizationId: req.user!.organizationId,
      OR: [
        { firstName: { contains: q } },
        { lastName: { contains: q } },
        { mrn: { contains: q } },
        { phone: { contains: q } },
      ],
    },
    take: 20,
  });
  res.json({ data: patients });
});

router.get('/:id', async (req: AuthRequest, res: Response) => {
  const patient = await prisma.patient.findFirst({
    where: { id: req.params.id, organizationId: req.user!.organizationId },
    include: {
      appointments: {
        orderBy: { scheduledAt: 'desc' },
        take: 10,
        include: { doctor: true, department: true, clinic: true },
      },
    },
  });
  if (!patient) return res.status(404).json({ errors: [{ message: 'Patient not found' }] });
  res.json({ data: patient });
});

router.get('/:id/timeline', async (req: AuthRequest, res: Response) => {
  const appointments = await prisma.appointment.findMany({
    where: { patientId: req.params.id, organizationId: req.user!.organizationId },
    include: {
      encounter: {
        include: { vitals: true, notes: true, labOrders: true, invoices: true },
      },
      doctor: true,
      department: true,
    },
    orderBy: { scheduledAt: 'desc' },
  });
  res.json({ data: appointments });
});

router.post('/', requireRoles(UserRole.RECEPTIONIST, UserRole.ADMIN, UserRole.NURSE), async (req: AuthRequest, res: Response) => {
  const schema = z.object({
    firstName: z.string().min(1),
    lastName: z.string().min(1),
    email: z.string().email().optional(),
    phone: z.string().optional(),
    dateOfBirth: z.string().optional(),
    gender: z.string().optional(),
    address: z.string().optional(),
    insuranceInfo: z.string().optional(),
    allergies: z.string().optional(),
    preferredLocale: z.string().default('en'),
  });
  try {
    const body = schema.parse(req.body);
    const count = await prisma.patient.count({ where: { organizationId: req.user!.organizationId } });
    const mrn = `MRN-${String(count + 1).padStart(6, '0')}`;

    const patient = await prisma.patient.create({
      data: {
        organizationId: req.user!.organizationId,
        mrn,
        firstName: body.firstName,
        lastName: body.lastName,
        email: body.email,
        phone: body.phone,
        dateOfBirth: body.dateOfBirth ? new Date(body.dateOfBirth) : undefined,
        gender: body.gender,
        address: body.address,
        insuranceInfo: body.insuranceInfo,
        allergies: body.allergies,
        preferredLocale: body.preferredLocale,
      },
    });

    if (req.user!.clinicId) {
      await prisma.patientClinicLink.create({
        data: { patientId: patient.id, clinicId: req.user!.clinicId, localMrn: mrn },
      });
    }

    res.status(201).json({ data: patient });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ errors: err.errors });
    }
    res.status(500).json({ errors: [{ message: 'Failed to create patient' }] });
  }
});

export default router;
