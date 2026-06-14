import { Router, Response } from 'express';
import { z } from 'zod';
import { UserRole } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { authenticate, AuthRequest, requireRoles } from '../middleware/auth.js';
import { smartBilling, sentimentAnalysis } from '../services/smartModules.js';

const router = Router();
router.use(authenticate);

router.post('/eligibility/check', requireRoles(UserRole.RECEPTIONIST, UserRole.ADMIN), async (req: AuthRequest, res: Response) => {
  const schema = z.object({ insuranceId: z.string(), serviceCodes: z.array(z.string()).optional() });
  try {
    const body = schema.parse(req.body);
    const result = await smartBilling.checkEligibility(body.insuranceId, body.serviceCodes);
    res.json({ data: result });
  } catch (err) {
    if (err instanceof z.ZodError) return res.status(400).json({ errors: err.errors });
    res.status(500).json({ errors: [{ message: 'Eligibility check failed' }] });
  }
});

router.post('/payments', requireRoles(UserRole.RECEPTIONIST, UserRole.ADMIN), async (req: AuthRequest, res: Response) => {
  const schema = z.object({
    invoiceId: z.string().uuid(),
    amount: z.number().positive(),
    method: z.string(),
    reference: z.string().optional(),
  });
  try {
    const body = schema.parse(req.body);
    const payment = await prisma.payment.create({ data: body });
    await prisma.invoice.update({ where: { id: body.invoiceId }, data: { status: 'paid' } });
    res.status(201).json({ data: payment });
  } catch (err) {
    if (err instanceof z.ZodError) return res.status(400).json({ errors: err.errors });
    res.status(500).json({ errors: [{ message: 'Payment failed' }] });
  }
});

router.post('/feedback', async (req: AuthRequest, res: Response) => {
  const schema = z.object({
    patientId: z.string().uuid(),
    clinicId: z.string().uuid(),
    rating: z.number().min(1).max(5),
    comment: z.string().optional(),
  });
  try {
    const body = schema.parse(req.body);
    let sentiment: string | undefined;
    let themes: string | undefined;

    const moduleActive = await prisma.smartModule.findFirst({
      where: { organizationId: req.user!.organizationId, moduleId: 'sentiment-v1', status: 'ACTIVE' },
    });
    if (moduleActive && body.comment) {
      const analysis = sentimentAnalysis.analyze(body.comment, body.rating);
      sentiment = analysis.sentiment;
      themes = JSON.stringify(analysis.themes);
    }

    const feedback = await prisma.feedback.create({
      data: { ...body, sentiment, themes },
    });
    res.status(201).json({ data: feedback });
  } catch (err) {
    if (err instanceof z.ZodError) return res.status(400).json({ errors: err.errors });
    res.status(500).json({ errors: [{ message: 'Feedback failed' }] });
  }
});

router.get('/analytics/sentiment', requireRoles(UserRole.ADMIN), async (req: AuthRequest, res: Response) => {
  const clinicId = req.query.clinicId as string;
  const feedback = await prisma.feedback.findMany({
    where: clinicId ? { clinicId } : undefined,
    orderBy: { createdAt: 'desc' },
    take: 100,
  });

  const summary = {
    total: feedback.length,
    avgRating: feedback.length ? feedback.reduce((s, f) => s + f.rating, 0) / feedback.length : 0,
    positive: feedback.filter((f) => f.sentiment === 'positive').length,
    negative: feedback.filter((f) => f.sentiment === 'negative').length,
    neutral: feedback.filter((f) => f.sentiment === 'neutral').length,
    recent: feedback.slice(0, 10),
  };
  res.json({ data: summary });
});

export default router;
