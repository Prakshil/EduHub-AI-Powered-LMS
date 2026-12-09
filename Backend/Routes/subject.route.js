import express from 'express';
import {
    createSubject,
    getAllSubjects,
    getSubjectById,
    updateSubject,
    deleteSubject,
    getDepartments,
} from '../Controllers/subject.controller.js';
import { isAuthenticated as verifyJWT } from '../middlewares/auth.middleware.js';
import { isAdmin } from '../middlewares/admin.middleware.js';
import { validateObjectIdParam } from '../middlewares/validateObjectId.js';
import { requireFields } from '../middlewares/validateRequest.js';

const router = express.Router();

// Public routes (authenticated users)
router.get('/', verifyJWT, getAllSubjects);
router.get('/departments', verifyJWT, getDepartments);
router.get('/:id', verifyJWT, validateObjectIdParam('id'), getSubjectById);

// Admin only routes
router.post('/', verifyJWT, isAdmin, requireFields(['name','code']), createSubject);
router.put('/:id', verifyJWT, isAdmin, validateObjectIdParam('id'), updateSubject);
router.delete('/:id', verifyJWT, isAdmin, validateObjectIdParam('id'), deleteSubject);

export default router;

