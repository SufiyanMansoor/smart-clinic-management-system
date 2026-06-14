import { Router, Response } from 'express';
import { z } from 'zod';
import { UserRole } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { authenticate, AuthRequest, requireRoles } from '../middleware/auth.js';
import { inventorySmart } from '../services/smartModules.js';

const router = Router();
router.use(authenticate);

router.get('/items', async (req: AuthRequest, res: Response) => {
  const clinicId = (req.query.clinicId as string) || req.user!.clinicId!;
  const items = await prisma.inventoryItem.findMany({
    where: { clinicId },
    orderBy: { name: 'asc' },
  });

  const moduleActive = await prisma.smartModule.findFirst({
    where: { organizationId: req.user!.organizationId, moduleId: 'inventory-smart-v1', status: 'ACTIVE' },
  });

  const enriched = moduleActive
    ? items.map((item) => ({
        ...item,
        alert: inventorySmart.checkStock(item.quantity, item.reorderLevel),
        daysToExpiry: item.expiryDate
          ? Math.ceil((item.expiryDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24))
          : null,
      }))
    : items;

  res.json({ data: enriched });
});

router.post('/items', requireRoles(UserRole.ADMIN, UserRole.NURSE), async (req: AuthRequest, res: Response) => {
  const schema = z.object({
    sku: z.string(),
    name: z.string(),
    category: z.string().default('medicine'),
    quantity: z.number().default(0),
    unit: z.string().default('units'),
    reorderLevel: z.number().default(10),
    expiryDate: z.string().optional(),
    batchNumber: z.string().optional(),
  });
  try {
    const body = schema.parse(req.body);
    const item = await prisma.inventoryItem.create({
      data: {
        clinicId: req.user!.clinicId!,
        ...body,
        expiryDate: body.expiryDate ? new Date(body.expiryDate) : undefined,
      },
    });
    res.status(201).json({ data: item });
  } catch (err) {
    if (err instanceof z.ZodError) return res.status(400).json({ errors: err.errors });
    res.status(500).json({ errors: [{ message: 'Failed to create item' }] });
  }
});

router.post('/transactions', requireRoles(UserRole.NURSE, UserRole.ADMIN, UserRole.LAB_TECH), async (req: AuthRequest, res: Response) => {
  const schema = z.object({
    itemId: z.string().uuid(),
    txnType: z.enum(['RESTOCK', 'DISPENSE', 'ADJUSTMENT', 'EXPIRED']),
    quantity: z.number().positive(),
    notes: z.string().optional(),
  });
  try {
    const body = schema.parse(req.body);
    const item = await prisma.inventoryItem.findUnique({ where: { id: body.itemId } });
    if (!item) return res.status(404).json({ errors: [{ message: 'Item not found' }] });

    const delta = body.txnType === 'RESTOCK' ? body.quantity : -body.quantity;
    const newQty = item.quantity + delta;
    if (newQty < 0) return res.status(400).json({ errors: [{ message: 'Insufficient stock' }] });

    const [txn, updated] = await prisma.$transaction([
      prisma.inventoryTransaction.create({ data: body }),
      prisma.inventoryItem.update({ where: { id: body.itemId }, data: { quantity: newQty } }),
    ]);
    res.status(201).json({ data: { transaction: txn, item: updated } });
  } catch (err) {
    if (err instanceof z.ZodError) return res.status(400).json({ errors: err.errors });
    res.status(500).json({ errors: [{ message: 'Transaction failed' }] });
  }
});

export default router;
