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
import { validateObjectIdParam } from '../middlewares/validateObjectId.js';
import { requireFields } from '../middlewares/validateRequest.js';
import { isTeacherOrAdmin } from '../middlewares/teacher.middleware.js';
import { assignmentUpload } from '../middlewares/assignmentUpload.middleware.js';

const router = express.Router();

// All routes require authentication
router.post('/', verifyJWT, isTeacherOrAdmin, assignmentUpload.array('attachments', 10), requireFields(['title','courseId','dueDate']), createAssignment);
router.post('/generate-exam', verifyJWT, isTeacherOrAdmin, generateExam);
router.get('/course/:courseId', verifyJWT, validateObjectIdParam('courseId'), getCourseAssignments);
router.get('/my-assignments', verifyJWT, getMyAssignments);
router.get('/:id', verifyJWT, validateObjectIdParam('id'), getAssignmentById);
router.put('/:id', verifyJWT, isTeacherOrAdmin, validateObjectIdParam('id'), assignmentUpload.array('attachments', 10), updateAssignment);
router.delete('/:id', verifyJWT, isTeacherOrAdmin, validateObjectIdParam('id'), deleteAssignment);
router.patch('/:id/toggle-publish', verifyJWT, isTeacherOrAdmin, validateObjectIdParam('id'), togglePublishAssignment);

export default router;
