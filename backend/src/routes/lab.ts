import { Router, Response } from 'express';
import { z } from 'zod';
import { LabOrderStatus, UserRole } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { authenticate, AuthRequest, requireRoles } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);

router.get('/orders', requireRoles(UserRole.LAB_TECH, UserRole.DOCTOR, UserRole.ADMIN), async (req: AuthRequest, res: Response) => {
  const status = req.query.status as LabOrderStatus | undefined;
  const where: Record<string, unknown> = {};
  if (status) where.status = status;

  const orders = await prisma.labOrder.findMany({
    where,
    include: {
      encounter: {
        include: {
          appointment: { include: { patient: true, doctor: true, department: true } },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ data: orders });
});

router.post('/orders/:id/results', requireRoles(UserRole.LAB_TECH), async (req: AuthRequest, res: Response) => {
  const schema = z.object({
    resultJson: z.string(),
    critical: z.boolean().default(false),
    sampleId: z.string().optional(),
  });
  try {
    const body = schema.parse(req.body);
    const order = await prisma.labOrder.update({
      where: { id: req.params.id },
      data: {
        resultJson: body.resultJson,
        critical: body.critical,
        sampleId: body.sampleId,
        status: 'COMPLETED',
      },
    });
    res.json({ data: order });
  } catch (err) {
    if (err instanceof z.ZodError) return res.status(400).json({ errors: err.errors });
    res.status(500).json({ errors: [{ message: 'Failed to submit results' }] });
  }
});

router.post('/orders/:id/verify', requireRoles(UserRole.LAB_TECH), async (req: AuthRequest, res: Response) => {
  const order = await prisma.labOrder.update({
    where: { id: req.params.id },
    data: { status: 'VERIFIED', verifiedAt: new Date() },
  });
  res.json({ data: order });
});

export default router;
