import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import { env } from './config/env.js';
import { requestLogger } from './middleware/requestLogger.js';
import authRoutes from './routes/auth.js';
import orgRoutes from './routes/organizations.js';
import patientRoutes from './routes/patients.js';
import appointmentRoutes from './routes/appointments.js';
import encounterRoutes from './routes/encounters.js';
import labRoutes from './routes/lab.js';
import inventoryRoutes from './routes/inventory.js';
import billingRoutes from './routes/billing.js';
import moduleRoutes from './routes/modules.js';
import smartRoutes from './routes/smart.js';
import { prisma } from './lib/prisma.js';

const app = express();

app.set('trust proxy', 1);
app.use(requestLogger);
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(compression());
app.use(cors({
  origin: env.corsOrigins,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

const limiter = rateLimit({
  windowMs: env.rateLimitWindowMs,
  max: env.rateLimitMax,
  standardHeaders: true,
  legacyHeaders: false,
  message: { errors: [{ message: 'Too many requests, please try again later' }] },
});
app.use('/v1', limiter);

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { errors: [{ message: 'Too many login attempts, please try again later' }] },
});

app.get('/health', async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({
      status: 'ok',
      service: 'Smart Clinic Management System API',
      version: '1.0.0',
      environment: env.NODE_ENV,
      timestamp: new Date().toISOString(),
    });
  } catch {
    res.status(503).json({ status: 'degraded', message: 'Database connection failed' });
  }
});

app.get('/', (_req, res) => {
  res.json({
    name: 'Smart Clinic API',
    docs: '/health',
    version: '1.0.0',
  });
});

app.use('/v1/auth/login', authLimiter);
app.use('/v1/auth', authRoutes);
app.use('/v1', orgRoutes);
app.use('/v1/patients', patientRoutes);
app.use('/v1/appointments', appointmentRoutes);
app.use('/v1/encounters', encounterRoutes);
app.use('/v1/lab', labRoutes);
app.use('/v1/inventory', inventoryRoutes);
app.use('/v1/billing', billingRoutes);
app.use('/v1/modules', moduleRoutes);
app.use('/v1/smart', smartRoutes);

app.use((_req, res) => {
  res.status(404).json({ errors: [{ message: 'Endpoint not found' }] });
});

app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('[ERROR]', err.message);
  res.status(500).json({
    errors: [{ message: env.isProduction ? 'Internal server error' : err.message }],
  });
});

const server = app.listen(env.port, () => {
  console.log(`✅ Smart Clinic API running on port ${env.port} [${env.NODE_ENV}]`);
});

async function shutdown(signal: string) {
  console.log(`${signal} received — shutting down gracefully`);
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
