import express from 'express';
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
import errorHandler from './middlewares/errorHandler.js';
dotenv.config();

const requiredEnv = ['MONGODB_URL', 'CLERK_PUBLISHABLE_KEY', 'CLERK_SECRET_KEY'];
const missingEnv = requiredEnv.filter((name) => !process.env[name]);
if (missingEnv.length > 0) {
  console.error(`Missing required environment variables: ${missingEnv.join(', ')}`);
  console.error('Create Backend/.env from Backend/.env.example and set the required values.');
  process.exit(1);
}
if (!process.env.CORS_ORIGIN) {
  console.warn('CORS_ORIGIN is not set. Falling back to localhost defaults.');
}

const app = express();
const PORT = process.env.PORT || 5000;
const HOST = '0.0.0.0';

// Basic security headers (lightweight helmet substitute)
app.disable('x-powered-by');
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
  next();
});

// Simple in-memory rate limit (per IP+path bucket)
const rateBuckets = new Map();
const rateLimit = ({ windowMs, max, keyPrefix = 'rl' }) => (req, res, next) => {
  const now = Date.now();
  const ip = req.ip || req.connection?.remoteAddress || 'unknown';
  const key = `${keyPrefix}:${ip}`;
  const entry = rateBuckets.get(key);
  if (!entry || entry.resetAt <= now) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return next();
  }
  entry.count += 1;
  if (entry.count > max) {
    return res.status(429).json({ statusCode: 429, success: false, message: 'Too many requests. Please try again later.', data: null, errors: [] });
  }
  next();
};

// CORS configuration - MUST be before routes
app.use(cors({
    origin: function (origin, callback) {
        if (!origin) return callback(null, true);

        const allowedOrigins = [
            'http://localhost:5173',
            'http://localhost:3000',
            process.env.CORS_ORIGIN,
        ].filter(Boolean);

        const isVercelDomain = origin.includes('.vercel.app');

        if (allowedOrigins.includes(origin) || isVercelDomain) {
            callback(null, true);
        } else {
            callback(null, false);
        }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
}));

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(cookieParser());

// Rate limit auth endpoints
app.use('/api/v1/auth', rateLimit({ windowMs: 15 * 60 * 1000, max: 200, keyPrefix: 'auth' }));
const hasClerkKeys = Boolean(process.env.CLERK_PUBLISHABLE_KEY && process.env.CLERK_SECRET_KEY);
if (hasClerkKeys) {
  app.use(clerkMiddleware());
} else {
  console.warn('?? Clerk keys missing (CLERK_PUBLISHABLE_KEY/CLERK_SECRET_KEY). Auth-protected API routes will return 401 until configured.');
}

// Simple healthcheck
app.get('/healthz', (req, res) => {
    res.status(200).json({ ok: true });
});

app.use('/api/v1', studentRoute);
// https://localhost:5000/api/v1/create/student
// https://localhost:5000/api/v1/get/students
// https://localhost:5000/api/v1/student
// https://localhost:5000/api/v1/update/student
// https://localhost:5000/api/v1/delete/student

app.use('/api/v1', userRoute);
// https://localhost:5000/api/v1/create/user
// https://localhost:5000/api/v1/get/users
// https://localhost:5000/api/v1/user
// https://localhost:5000/api/v1/update/user
// https://localhost:5000/api/v1/delete/user

app.use('/api/v1/admin', adminRoute);
// https://localhost:5000/api/v1/admin/stats
// https://localhost:5000/api/v1/admin/users
// https://localhost:5000/api/v1/admin/users/:id

// Academic Management Routes
app.use('/api/v1/subjects', subjectRoute);
app.use('/api/v1/semesters', semesterRoute);
app.use('/api/v1/courses', courseRoute);
app.use('/api/v1/enrollments', enrollmentRoute);
app.use('/api/v1/grades', gradeRoute);
app.use('/api/v1/people', peopleRoute);

// Exam Generation Route
app.use('/api/v1/exam', examRoute);

// Communication Routes
app.use('/api/v1/announcements', announcementRoute);
app.use('/api/v1/assignments', assignmentRoute);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ statusCode: 404, success: false, message: `Route not found: ${req.method} ${req.originalUrl}`, data: null, errors: [] });
});

// Global error handler should be the last middleware
app.use(errorHandler);

// Database connection and server start
ConnectDB()
    .then(() => {
        console.log(`Database ${process.env.DB_NAME} connected successfully`);
        // Start the server
        app.listen(PORT, HOST, () => {
            console.log(`✅ Server is listening on http://${HOST}:${PORT}`);
            console.log(`📡 API endpoints available at http://${HOST}:${PORT}/api/v1`);
        });
    })
    .catch((error) => {
        console.error("❌ Database connection failed:", error);
        console.error("⚠️  Server will not start without database connection.");
        console.error("💡 Please check your MONGODB_URL and DB_NAME in .env file");
        process.exit(1);
    });
