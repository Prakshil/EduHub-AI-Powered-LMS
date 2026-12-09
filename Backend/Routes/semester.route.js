import express from 'express';
import {
    createSemester,
    getAllSemesters,
    getCurrentSemester,
    getSemesterById,
    updateSemester,
    deleteSemester,
    setCurrentSemester,
} from '../Controllers/semester.controller.js';
import { isAuthenticated as verifyJWT } from '../middlewares/auth.middleware.js';
import { isAdmin } from '../middlewares/admin.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import { idParam, semesterCreateSchema, paginationSchema } from '../validation/resources.schema.js';

const router = express.Router();

router.get('/', verifyJWT, validate({ query: paginationSchema }), getAllSemesters);
router.get('/current', verifyJWT, getCurrentSemester);
router.get('/:id', verifyJWT, validate({ params: idParam }), getSemesterById);

router.post('/', verifyJWT, isAdmin, validate({ body: semesterCreateSchema }), createSemester);
router.put('/:id', verifyJWT, isAdmin, validate({ params: idParam }), updateSemester);
router.delete('/:id', verifyJWT, isAdmin, validate({ params: idParam }), deleteSemester);
router.patch('/:id/set-current', verifyJWT, isAdmin, validate({ params: idParam }), setCurrentSemester);

export default router;
