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
import { validateObjectIdParam } from '../middlewares/validateObjectId.js';
import { requireFields } from '../middlewares/validateRequest.js';

const router = express.Router();

// Read-only semester info (authenticated)
router.get('/', verifyJWT, getAllSemesters);
router.get('/current', verifyJWT, getCurrentSemester);
router.get('/:id', verifyJWT, validateObjectIdParam('id'), getSemesterById);

// Admin only routes
router.post('/', verifyJWT, isAdmin, requireFields(['name', 'academicYear', 'startDate', 'endDate']), createSemester);
router.put('/:id', verifyJWT, isAdmin, validateObjectIdParam('id'), updateSemester);
router.delete('/:id', verifyJWT, isAdmin, validateObjectIdParam('id'), deleteSemester);
router.patch('/:id/set-current', verifyJWT, isAdmin, validateObjectIdParam('id'), setCurrentSemester);

export default router;
