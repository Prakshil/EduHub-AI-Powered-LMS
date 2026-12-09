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
import { validate } from '../middlewares/validate.middleware.js';
import { idParam, subjectCreateSchema, paginationSchema } from '../validation/resources.schema.js';

const router = express.Router();

router.get('/', verifyJWT, validate({ query: paginationSchema }), getAllSubjects);
router.get('/departments', verifyJWT, getDepartments);
router.get('/:id', verifyJWT, validate({ params: idParam }), getSubjectById);

router.post('/', verifyJWT, isAdmin, validate({ body: subjectCreateSchema }), createSubject);
router.put('/:id', verifyJWT, isAdmin, validate({ params: idParam }), updateSubject);
router.delete('/:id', verifyJWT, isAdmin, validate({ params: idParam }), deleteSubject);

export default router;
