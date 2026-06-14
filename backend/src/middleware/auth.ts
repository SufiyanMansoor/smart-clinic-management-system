import { Request, Response, NextFunction } from 'express';
import { UserRole } from '@prisma/client';
import { verifyToken, JwtPayload } from '../lib/jwt.js';

export interface AuthRequest extends Request {
  user?: JwtPayload;
}

export function authenticate(req: AuthRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    return res.status(401).json({ errors: [{ message: 'Authentication required' }] });
  }
  try {
    req.user = verifyToken(header.slice(7));
    next();
  } catch {
    return res.status(401).json({ errors: [{ message: 'Invalid or expired token' }] });
  }
}

export function requireRoles(...roles: UserRole[]) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ errors: [{ message: 'Insufficient permissions' }] });
    }
    next();
  };
}

export function auditLog(
  organizationId: string,
  actorId: string | undefined,
  resource: string,
  action: string,
  details?: string,
  ip?: string
) {
  const { prisma } = require('../lib/prisma.js');
  return prisma.auditLog.create({
    data: { organizationId, actorId, resource, action, details, ipAddress: ip },
  });
}
