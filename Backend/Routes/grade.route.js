import express from 'express';
import {
    assignGrade,
    finalizeGrade,
    getMyGrades,
    getGradeById,
    getCourseGrades,
    generateTranscript,
    getGradeAnalytics,
    bulkFinalizeGrades,
    createGrade,
    getTeacherGradeAnalytics,
    getAdminGradeAnalytics,
} from '../Controllers/grade.controller.js';
import { isAuthenticated as verifyJWT } from '../middlewares/auth.middleware.js';
import { isAdmin } from '../middlewares/admin.middleware.js';
import { isTeacherOrAdmin } from '../middlewares/teacher.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import { idParam, courseIdParam, studentIdParam, paginationSchema } from '../validation/resources.schema.js';
import { z } from 'zod';
import { objectIdSchema } from '../validation/common.schema.js';

const router = express.Router();
const gradeIdParam = z.object({ gradeId: objectIdSchema });
const enrollmentIdParam = z.object({ enrollmentId: objectIdSchema });

// Student routes
router.get('/my-grades', verifyJWT, getMyGrades);
router.get('/transcript', verifyJWT, generateTranscript);
router.get('/transcript/:studentId', verifyJWT, validate({ params: studentIdParam }), generateTranscript);
router.get('/analytics', verifyJWT, getGradeAnalytics);
router.get('/analytics/:studentId', verifyJWT, validate({ params: studentIdParam }), getGradeAnalytics);

// Teacher routes
router.post('/', verifyJWT, isTeacherOrAdmin, createGrade); // Direct grade creation
router.get('/course/:courseId', verifyJWT, isTeacherOrAdmin, validate({ params: courseIdParam, query: paginationSchema }), getCourseGrades);
router.post('/assign/:enrollmentId', verifyJWT, isTeacherOrAdmin, validate({ params: enrollmentIdParam }), assignGrade);
router.patch('/finalize/:gradeId', verifyJWT, isTeacherOrAdmin, validate({ params: gradeIdParam }), finalizeGrade);
router.post('/bulk-finalize/:courseId', verifyJWT, isTeacherOrAdmin, validate({ params: courseIdParam }), bulkFinalizeGrades);
router.get('/analytics/teacher/overview', verifyJWT, isTeacherOrAdmin, getTeacherGradeAnalytics);
router.get('/analytics/admin/overview', verifyJWT, isAdmin, getAdminGradeAnalytics);

// Generic route must come last to avoid intercepting analytics paths
router.get('/:id', verifyJWT, validate({ params: idParam }), getGradeById);

export default router;
