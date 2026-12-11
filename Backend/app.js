import express from 'express';
import path from 'path';
import dotenv from 'dotenv';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import { clerkMiddleware } from '@clerk/express';
import ConnectDB from './Config/dbConnect.js';
import studentRoute from './Routes/student.route.js';
import userRoute from './Routes/user.route.js';
import adminRoute from './Routes/admin.route.js';
import subjectRoute from './Routes/subject.route.js';
import examRoute from './Routes/exam.route.js';
import semesterRoute from './Routes/semester.route.js';
import courseRoute from './Routes/course.route.js';
import enrollmentRoute from './Routes/enrollment.route.js';
import gradeRoute from './Routes/grade.route.js';
import announcementRoute from './Routes/announcement.route.js';
import assignmentRoute from './Routes/assignment.route.js';
import peopleRoute from './Routes/people.route.js';
import notificationRoute from './Routes/notification.route.js';
import webhookRoute from './Routes/webhook.route.js';
import errorHandler from './middlewares/errorHandler.js';
import { requestIdMiddleware } from './middlewares/requestId.middleware.js';
import { createRateLimiter } from './middlewares/rateLimit.middleware.js';
import { requestLogger } from './middlewares/requestLogger.middleware.js';
import { requestMetrics } from './middlewares/metrics.middleware.js';
import { logger } from './utils/logger.js';
import { initMonitoring } from './utils/monitoring.js';

dotenv.config();

const isProd = process.env.NODE_ENV === 'production';
const requiredEnv = ['CLERK_PUBLISHABLE_KEY', 'CLERK_SECRET_KEY'];
if (!process.env.MONGODB_URL && !process.env.MONGODB_URI) requiredEnv.push('MONGODB_URI (or MONGODB_URL)');
if (isProd) {
  const hasCorsOrigin = Boolean(process.env.CORS_ALLOWED_ORIGINS || process.env.CORS_ORIGIN || process.env.FRONTEND_URL);
  if (!hasCorsOrigin) requiredEnv.push('CORS_ALLOWED_ORIGINS (or FRONTEND_URL)');
}
const missingEnv = requiredEnv.filter((name) => !process.env[name]);
if (missingEnv.length > 0) {
  console.error(`Missing required environment variables: ${missingEnv.join(', ')}`);
  console.error('Check the env vars (Render: Dashboard ? Environment, or local: .env in Backend/).');
  process.exit(1);
}
if (isProd && !(process.env.CLERK_WEBHOOK_SIGNING_SECRET || process.env.CLERK_WEBHOOK_SECRET)) {
  logger.warn('config.webhook_secret_missing', { message: 'CLERK_WEBHOOK_SIGNING_SECRET not set; webhooks will be rejected until configured.' });
}

ConnectDB();

const PORT = process.env.PORT || 5000;
const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(requestIdMiddleware);
app.use(requestLogger);
app.use(requestMetrics);

const normalizeOrigin = (value) => String(value || '').trim().replace(/\/$/, '');
const configuredOrigins = (process.env.CORS_ALLOWED_ORIGINS || process.env.CORS_ORIGIN || process.env.FRONTEND_URL || 'http://localhost:5173')
  .split(',')
  .map(normalizeOrigin)
  .filter(Boolean);
const localhostOriginPattern = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i;
const vercelPreviewPattern = /^https:\/\/[a-z0-9-]+\.vercel\.app$/i;
const allowVercelPreviews = String(process.env.CORS_ALLOW_VERCEL_PREVIEWS || '').toLowerCase() === 'true'
  || configuredOrigins.some((o) => vercelPreviewPattern.test(o));
const isAllowedOrigin = (origin) => {
  const normalized = normalizeOrigin(origin);
  if (configuredOrigins.includes(normalized)) return true;
  if (!isProd && localhostOriginPattern.test(normalized)) return true;
  // Allow Vercel preview/prod deployments when a Vercel frontend is configured (or explicitly enabled).
  if (allowVercelPreviews && vercelPreviewPattern.test(normalized)) return true;
  return false;
};

const corsOptions = {
  origin(origin, callback) {
    if (!origin) return callback(null, true); // server-to-server / curl
    if (isAllowedOrigin(origin)) return callback(null, true);
    return callback(new Error(`CORS blocked for origin: ${origin}`));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  optionsSuccessStatus: 200,
};
app.use(cors(corsOptions));

// Minimal security headers (kept dependency-free; helmet can replace later).
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
  if (isProd) res.setHeader('Strict-Transport-Security', 'max-age=15552000; includeSubDomains');
  next();
});

const globalLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 300, keyPrefix: 'global' });
const authLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 60, keyPrefix: 'auth', message: 'Too many auth requests, please try again later.' });
const adminLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 120, keyPrefix: 'admin', message: 'Too many admin requests, please try again later.' });
app.use(globalLimiter);

// Clerk webhooks need raw body for signature verification.
app.use('/api/v1/webhooks', express.raw({ type: 'application/json', limit: '1mb' }), webhookRoute);

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(cookieParser());
app.use(clerkMiddleware());

app.get('/api/v1/health', (req, res) => {
  res.json({ status: 'ok', message: 'Server is running', requestId: req.requestId });
});

app.use('/api/v1/auth', authLimiter);
app.use('/api/v1/', userRoute);     // user routes: /user/:id, /update/user/:id, etc.
app.use('/api/v1', studentRoute);
app.use('/api/v1/admin', adminLimiter, adminRoute);
app.use('/api/v1/subjects', subjectRoute);
app.use('/api/v1/exams', examRoute);
app.use('/api/v1/semesters', semesterRoute);
app.use('/api/v1/courses', courseRoute);
app.use('/api/v1/enrollments', enrollmentRoute);
app.use('/api/v1/grades', gradeRoute);
app.use('/api/v1/announcements', announcementRoute);
app.use('/api/v1/assignments', assignmentRoute);
app.use('/api/v1', peopleRoute);
app.use('/api/v1/notifications', notificationRoute);

app.use((req, res) => {
  res.status(404).json({ success: false, statusCode: 404, message: 'Route not found', data: null, errors: [], requestId: req.requestId });
});
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});