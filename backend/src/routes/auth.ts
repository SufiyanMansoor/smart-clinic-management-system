import { Router, Response } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { signToken } from '../lib/jwt.js';
import { authenticate, AuthRequest } from '../middleware/auth.js';

const router = Router();

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
  clinicId: z.string().uuid().optional(),
});

router.post('/login', async (req, res: Response) => {
  try {
    const { email, password, clinicId } = loginSchema.parse(req.body);
    const user = await prisma.user.findUnique({
      where: { email },
      include: {
        assignments: { include: { clinic: true, department: true } },
        organization: true,
      },
    });

    if (!user || !user.isActive) {
      return res.status(401).json({ errors: [{ message: 'Invalid credentials' }] });
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return res.status(401).json({ errors: [{ message: 'Invalid credentials' }] });
    }

    const assignment = clinicId
      ? user.assignments.find((a) => a.clinicId === clinicId)
      : user.assignments[0];

    if (!assignment) {
      return res.status(400).json({ errors: [{ message: 'No clinic assignment found' }] });
    }

    const token = signToken({
      userId: user.id,
      organizationId: user.organizationId,
      email: user.email,
      role: assignment.role,
      clinicId: assignment.clinicId,
      departmentId: assignment.departmentId ?? undefined,
    });

    res.json({
      data: {
        token,
        user: {
          id: user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          role: assignment.role,
          clinicId: assignment.clinicId,
          clinicName: assignment.clinic.name,
          departmentId: assignment.departmentId,
          departmentName: assignment.department?.name,
          organizationId: user.organizationId,
          organizationName: user.organization.name,
        },
        clinics: user.assignments.map((a) => ({
          id: a.clinicId,
          name: a.clinic.name,
          role: a.role,
          departmentId: a.departmentId,
          departmentName: a.department?.name,
        })),
      },
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ errors: err.errors.map((e) => ({ message: e.message })) });
    }
    console.error(err);
    res.status(500).json({ errors: [{ message: 'Login failed' }] });
  }
});

router.get('/me', authenticate, async (req: AuthRequest, res: Response) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user!.userId },
    include: {
      assignments: { include: { clinic: true, department: true } },
      organization: true,
    },
  });
  if (!user) return res.status(404).json({ errors: [{ message: 'User not found' }] });

  res.json({
    data: {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: req.user!.role,
      clinicId: req.user!.clinicId,
      organizationId: user.organizationId,
      organizationName: user.organization.name,
      clinics: user.assignments.map((a) => ({
        id: a.clinicId,
        name: a.clinic.name,
        role: a.role,
      })),
    },
  });
});

export default router;
