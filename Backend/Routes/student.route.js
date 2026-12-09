import express from 'express';
import auth from '../middlewares/auth.middleware.js';
import { upload } from '../middlewares/multer.middleware.js';
import { isAdmin } from '../middlewares/admin.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import { idParam, paginationSchema } from '../validation/resources.schema.js';
const router = express.Router();
import { createStudent, getAllStudents, singleStudent, updateStudent, deleteStudent } from '../Controllers/student.controller.js';

router.post('/create/student', auth, isAdmin, upload.single('profileImage'), createStudent);
router.get('/get/students', auth, isAdmin, validate({ query: paginationSchema }), getAllStudents);
router.get('/student/:id', auth, isAdmin, validate({ params: idParam }), singleStudent);
router.put('/update/student/:id', auth, isAdmin, validate({ params: idParam }), upload.single('profileImage'), updateStudent);
router.delete('/delete/student/:id', auth, isAdmin, validate({ params: idParam }), deleteStudent);

export default router;
