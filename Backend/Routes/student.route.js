import express from 'express';
import auth from '../middlewares/auth.middleware.js'; // already correct, no change needed
import { upload } from '../middlewares/multer.middleware.js';
import { isAdmin } from '../middlewares/admin.middleware.js';
import { validateObjectIdParam } from '../middlewares/validateObjectId.js';
const router = express.Router();
import {createStudent, getAllStudents, singleStudent, updateStudent, deleteStudent} from '../Controllers/student.controller.js';

router.post('/create/student', auth, isAdmin, upload.single('profileImage'), createStudent);
router.get('/get/students', auth, isAdmin, getAllStudents);
router.get('/student/:id', auth, isAdmin, validateObjectIdParam('id'), singleStudent);
router.put('/update/student/:id', auth, isAdmin, validateObjectIdParam('id'), upload.single('profileImage'), updateStudent);
router.delete('/delete/student/:id', auth, isAdmin, validateObjectIdParam('id'), deleteStudent);

export default router;
