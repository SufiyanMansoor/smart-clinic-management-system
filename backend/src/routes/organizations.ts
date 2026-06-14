import { Router, Response } from 'express';
import { z } from 'zod';
import { UserRole } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { authenticate, AuthRequest, requireRoles } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);

router.get('/clinics', async (req: AuthRequest, res: Response) => {
  const clinics = await prisma.clinic.findMany({
    where: { organizationId: req.user!.organizationId, isActive: true },
    include: { departments: { where: { isActive: true } } },
  });
  res.json({ data: clinics });
});

router.post('/clinics', requireRoles(UserRole.ADMIN), async (req: AuthRequest, res: Response) => {
  const schema = z.object({
    name: z.string().min(1),
    address: z.string().optional(),
    timezone: z.string().default('UTC'),
    locale: z.string().default('en'),
    currencyCode: z.string().default('USD'),
  });
  try {
    const body = schema.parse(req.body);
    const clinic = await prisma.clinic.create({
      data: { ...body, organizationId: req.user!.organizationId },
    });
    res.status(201).json({ data: clinic });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ errors: err.errors });
    }
    res.status(500).json({ errors: [{ message: 'Failed to create clinic' }] });
  }
});

router.get('/departments', async (req: AuthRequest, res: Response) => {
  const clinicId = (req.query.clinicId as string) || req.user!.clinicId;
  const departments = await prisma.department.findMany({
    where: { clinicId, isActive: true },
  });
  res.json({ data: departments });
});

router.get('/staff', requireRoles(UserRole.ADMIN, UserRole.RECEPTIONIST), async (req: AuthRequest, res: Response) => {
  const clinicId = (req.query.clinicId as string) || req.user!.clinicId;
  const staff = await prisma.staffAssignment.findMany({
    where: { clinicId },
    include: { user: true, department: true },
  });
  res.json({
    data: staff.map((s) => ({
      id: s.user.id,
      firstName: s.user.firstName,
      lastName: s.user.lastName,
      email: s.user.email,
      role: s.role,
      department: s.department?.name,
    })),
  });
});

router.get('/dashboard-stats', async (req: AuthRequest, res: Response) => {
  const clinicId = req.user!.clinicId!;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const inventoryItems = await prisma.inventoryItem.findMany({ where: { clinicId } });
  const lowStock = inventoryItems.filter((i) => i.quantity <= i.reorderLevel).length;

  const [todayAppointments, pendingLabs, activeModules] = await Promise.all([
    prisma.appointment.count({
      where: { clinicId, scheduledAt: { gte: today, lt: tomorrow }, status: { not: 'CANCELLED' } },
    }),
    prisma.labOrder.count({ where: { status: { in: ['PENDING', 'IN_PROGRESS'] } } }),
    prisma.smartModule.count({ where: { organizationId: req.user!.organizationId, status: 'ACTIVE' } }),
  ]);

  const checkedIn = await prisma.appointment.count({
    where: { clinicId, scheduledAt: { gte: today, lt: tomorrow }, status: 'CHECKED_IN' },
  });

  const completed = await prisma.appointment.count({
    where: { clinicId, scheduledAt: { gte: today, lt: tomorrow }, status: 'COMPLETED' },
  });

  const revenue = await prisma.payment.aggregate({
    _sum: { amount: true },
    where: {
      createdAt: { gte: today, lt: tomorrow },
      invoice: { encounter: { appointment: { clinicId } } },
    },
  });

  res.json({
    data: {
      todayAppointments,
      checkedIn,
      completed,
      pendingLabs,
      lowStockItems: lowStock,
      activeModules,
      todayRevenue: revenue._sum.amount ?? 0,
    },
  });
});

export default router;
