import express from 'express';
import {
    enrollInCourse,
    dropCourse,
    getMyEnrollments,
    getEnrollmentById,
    updateEnrollmentProgress,
    updateEnrollmentScores,
    getCourseEnrollments,
    adminEnrollStudent,
    getStudentEnrollments,
} from '../Controllers/enrollment.controller.js';
import { isAuthenticated as verifyJWT } from '../middlewares/auth.middleware.js';
import { isAdmin } from '../middlewares/admin.middleware.js';
import { isTeacherOrAdmin } from '../middlewares/teacher.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import {
  enrollSchema,
  adminEnrollSchema,
  enrollmentIdParamSchema,
  enrollmentIdParamSchemaAlias,
  courseIdParamSchema,
  studentIdParamSchema,
  progressSchema,
  scoresSchema,
} from '../validation/enrollment.schema.js';

const router = express.Router();

// Student routes
router.post('/enroll', verifyJWT, validate({ body: enrollSchema }), enrollInCourse);
router.get('/my-enrollments', verifyJWT, getMyEnrollments);
router.patch('/:enrollmentId/drop', verifyJWT, validate({ params: enrollmentIdParamSchema }), dropCourse);

// Teacher routes
router.get('/student/:studentId', verifyJWT, isTeacherOrAdmin, validate({ params: studentIdParamSchema }), getStudentEnrollments);
router.get('/course/:courseId', verifyJWT, isTeacherOrAdmin, validate({ params: courseIdParamSchema }), getCourseEnrollments);
router.patch('/:enrollmentId/progress', verifyJWT, isTeacherOrAdmin, validate({ params: enrollmentIdParamSchema, body: progressSchema }), updateEnrollmentProgress);
router.patch('/:enrollmentId/scores', verifyJWT, isTeacherOrAdmin, validate({ params: enrollmentIdParamSchema, body: scoresSchema }), updateEnrollmentScores);

// Shared route (after specific ones)
router.get('/:id', verifyJWT, validate({ params: enrollmentIdParamSchemaAlias }), getEnrollmentById);

// Admin routes
router.post('/admin-enroll', verifyJWT, isAdmin, validate({ body: adminEnrollSchema }), adminEnrollStudent);

export default router;
