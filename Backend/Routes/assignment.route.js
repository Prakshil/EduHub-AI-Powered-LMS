import express from 'express';
import {
    createAssignment,
    getCourseAssignments,
    getMyAssignments,
    getAssignmentById,
    updateAssignment,
    deleteAssignment,
    togglePublishAssignment,
    generateExam,
} from '../Controllers/assignment.controller.js';
import { isAuthenticated as verifyJWT } from '../middlewares/auth.middleware.js';
import { isTeacherOrAdmin } from '../middlewares/teacher.middleware.js';
import { assignmentUpload } from '../middlewares/assignmentUpload.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import { idParam, courseIdParam, assignmentCreateSchema, examGenerateSchema } from '../validation/resources.schema.js';

const router = express.Router();

router.post('/', verifyJWT, isTeacherOrAdmin, assignmentUpload.array('attachments', 10), validate({ body: assignmentCreateSchema }), createAssignment);
router.post('/generate-exam', verifyJWT, isTeacherOrAdmin, validate({ body: examGenerateSchema }), generateExam);
router.get('/course/:courseId', verifyJWT, validate({ params: courseIdParam }), getCourseAssignments);
router.get('/my-assignments', verifyJWT, getMyAssignments);
router.get('/:id', verifyJWT, validate({ params: idParam }), getAssignmentById);
router.put('/:id', verifyJWT, isTeacherOrAdmin, validate({ params: idParam }), assignmentUpload.array('attachments', 10), updateAssignment);
router.delete('/:id', verifyJWT, isTeacherOrAdmin, validate({ params: idParam }), deleteAssignment);
router.patch('/:id/toggle-publish', verifyJWT, isTeacherOrAdmin, validate({ params: idParam }), togglePublishAssignment);

export default router;
