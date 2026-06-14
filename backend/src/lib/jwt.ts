import jwt from 'jsonwebtoken';
import { UserRole } from '@prisma/client';

import { env } from '../config/env.js';

const JWT_SECRET = env.JWT_SECRET;

export interface JwtPayload {
  userId: string;
  organizationId: string;
  email: string;
  role: UserRole;
  clinicId?: string;
  departmentId?: string;
}

export function signToken(payload: JwtPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '8h' });
}

export function verifyToken(token: string): JwtPayload {
  return jwt.verify(token, JWT_SECRET) as JwtPayload;
}
