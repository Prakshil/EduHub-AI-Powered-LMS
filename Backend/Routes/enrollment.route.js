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
import { validateObjectIdParam } from '../middlewares/validateObjectId.js';
import { requireFields } from '../middlewares/validateRequest.js';
import { isAdmin } from '../middlewares/admin.middleware.js';
import { isTeacherOrAdmin } from '../middlewares/teacher.middleware.js';

const router = express.Router();

// Student routes
router.post('/enroll', verifyJWT, requireFields(['courseId']), enrollInCourse);
router.get('/my-enrollments', verifyJWT, getMyEnrollments);
router.patch('/:enrollmentId/drop', verifyJWT, validateObjectIdParam('enrollmentId'), dropCourse);

// Teacher routes
router.get('/student/:studentId', verifyJWT, isTeacherOrAdmin, validateObjectIdParam('studentId'), getStudentEnrollments);
router.get('/course/:courseId', verifyJWT, isTeacherOrAdmin, validateObjectIdParam('courseId'), getCourseEnrollments);
router.patch('/:enrollmentId/progress', verifyJWT, isTeacherOrAdmin, validateObjectIdParam('enrollmentId'), updateEnrollmentProgress);
router.patch('/:enrollmentId/scores', verifyJWT, isTeacherOrAdmin, validateObjectIdParam('enrollmentId'), updateEnrollmentScores);

// Shared route (after specific ones)
router.get('/:id', verifyJWT, validateObjectIdParam('id'), getEnrollmentById);

// Admin routes
router.post('/admin-enroll', verifyJWT, isAdmin, requireFields(['studentId','courseId']), adminEnrollStudent);

export default router;

