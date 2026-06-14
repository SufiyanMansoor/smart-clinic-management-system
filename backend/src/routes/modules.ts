import { Router, Response } from 'express';
import multer from 'multer';
import fs from 'fs';
import path from 'path';
import { UserRole } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { authenticate, AuthRequest, requireRoles } from '../middleware/auth.js';
import {
  validateManifest,
  sandboxValidate,
  computeChecksum,
  ensureUploadDir,
  ModuleManifest,
} from '../services/smartModules.js';

const router = Router();
router.use(authenticate);
router.use(requireRoles(UserRole.ADMIN));

const upload = multer({
  dest: ensureUploadDir(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['.json', '.scmspkg'];
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, allowed.includes(ext));
  },
});

router.get('/', async (req: AuthRequest, res: Response) => {
  const modules = await prisma.smartModule.findMany({
    where: { organizationId: req.user!.organizationId },
    orderBy: { createdAt: 'desc' },
  });
  res.json({
    data: modules.map((m) => ({
      ...m,
      manifest: JSON.parse(m.manifestJson),
      scope: m.scopeJson ? JSON.parse(m.scopeJson) : null,
      config: m.configJson ? JSON.parse(m.configJson) : null,
    })),
  });
});

router.post('/upload', upload.single('package'), async (req: AuthRequest, res: Response) => {
  try {
    let manifest: ModuleManifest;
    let packagePath: string | undefined;

    if (req.file) {
      packagePath = req.file.path;
      const content = fs.readFileSync(req.file.path, 'utf-8');
      manifest = JSON.parse(content);
    } else if (req.body.manifest) {
      manifest = typeof req.body.manifest === 'string' ? JSON.parse(req.body.manifest) : req.body.manifest;
    } else {
      return res.status(400).json({ errors: [{ message: 'No module package or manifest provided' }] });
    }

    const validation = validateManifest(manifest);
    if (!validation.valid) {
      return res.status(400).json({ errors: validation.errors.map((e) => ({ message: e })) });
    }

    if (manifest.checksum_sha256) {
      const content = JSON.stringify(manifest);
      const checksum = computeChecksum(content);
      if (checksum !== manifest.checksum_sha256) {
        return res.status(400).json({ errors: [{ message: 'Checksum mismatch' }] });
      }
    }

    const existing = await prisma.smartModule.findFirst({
      where: {
        organizationId: req.user!.organizationId,
        moduleId: manifest.module_id,
        version: manifest.version,
      },
    });

    if (existing) {
      return res.status(409).json({ errors: [{ message: 'Module version already exists' }] });
    }

    const mod = await prisma.smartModule.create({
      data: {
        organizationId: req.user!.organizationId,
        moduleId: manifest.module_id,
        name: manifest.name,
        version: manifest.version,
        status: 'UPLOADED',
        manifestJson: JSON.stringify(manifest),
        packagePath,
      },
    });

    await prisma.moduleAuditLog.create({
      data: { moduleId: mod.id, action: 'UPLOADED', actorId: req.user!.userId, details: manifest.module_id },
    });

    res.status(201).json({ data: { ...mod, manifest } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ errors: [{ message: 'Upload failed' }] });
  }
});

router.post('/:id/validate', async (req: AuthRequest, res: Response) => {
  const mod = await prisma.smartModule.findFirst({
    where: { id: req.params.id, organizationId: req.user!.organizationId },
  });
  if (!mod) return res.status(404).json({ errors: [{ message: 'Module not found' }] });

  const manifest: ModuleManifest = JSON.parse(mod.manifestJson);
  const validation = validateManifest(manifest);
  if (!validation.valid) {
    await prisma.smartModule.update({ where: { id: mod.id }, data: { status: 'FAILED' } });
    return res.status(400).json({ errors: validation.errors.map((e) => ({ message: e })) });
  }

  const sandbox = await sandboxValidate(manifest);
  const status = sandbox.passed ? 'VALIDATED' : 'FAILED';

  await prisma.smartModule.update({ where: { id: mod.id }, data: { status } });
  await prisma.moduleAuditLog.create({
    data: { moduleId: mod.id, action: 'VALIDATED', actorId: req.user!.userId, details: sandbox.logs.join('\n') },
  });

  res.json({ data: { status, logs: sandbox.logs } });
});

router.post('/:id/activate', async (req: AuthRequest, res: Response) => {
  const mod = await prisma.smartModule.findFirst({
    where: { id: req.params.id, organizationId: req.user!.organizationId },
  });
  if (!mod) return res.status(404).json({ errors: [{ message: 'Module not found' }] });
  if (mod.status !== 'VALIDATED' && mod.status !== 'INACTIVE') {
    return res.status(400).json({ errors: [{ message: 'Module must be validated before activation' }] });
  }

  const updated = await prisma.smartModule.update({
    where: { id: mod.id },
    data: {
      status: 'ACTIVE',
      scopeJson: JSON.stringify(req.body.scope || { organization: true }),
      configJson: JSON.stringify(req.body.config || {}),
    },
  });

  await prisma.moduleAuditLog.create({
    data: { moduleId: mod.id, action: 'ACTIVATED', actorId: req.user!.userId },
  });

  res.json({ data: updated });
});

router.post('/:id/deactivate', async (req: AuthRequest, res: Response) => {
  const mod = await prisma.smartModule.update({
    where: { id: req.params.id },
    data: { status: 'INACTIVE' },
  });
  await prisma.moduleAuditLog.create({
    data: { moduleId: mod.id, action: 'DEACTIVATED', actorId: req.user!.userId },
  });
  res.json({ data: mod });
});

router.get('/:id/audit', async (req: AuthRequest, res: Response) => {
  const logs = await prisma.moduleAuditLog.findMany({
    where: { moduleId: req.params.id },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ data: logs });
});

export default router;
