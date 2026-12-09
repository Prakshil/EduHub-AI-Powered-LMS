import express from 'express';
import {
    createCourse,
    getAllCourses,
    getCourseById,
    updateCourse,
    deleteCourse,
    getCoursesByTeacher,
    getAvailableCourses,
    getCourseStudents,
    assignTeacherToCourse,
    removeTeacherFromCourse,
    getUnassignedCourses,
} from '../Controllers/course.controller.js';
import { isAuthenticated as verifyJWT } from '../middlewares/auth.middleware.js';
import { isAdmin } from '../middlewares/admin.middleware.js';
import { isTeacherOrAdmin } from '../middlewares/teacher.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import { idParam, teacherIdParam, courseCreateSchema, courseUpdateSchema, assignTeacherSchema, paginationSchema } from '../validation/resources.schema.js';

const router = express.Router();

router.get('/unassigned', verifyJWT, isAdmin, getUnassignedCourses);
router.get('/', verifyJWT, validate({ query: paginationSchema }), getAllCourses);
router.get('/available', verifyJWT, validate({ query: paginationSchema }), getAvailableCourses);
router.get('/my-courses', verifyJWT, isTeacherOrAdmin, getCoursesByTeacher);
router.get('/teacher/:teacherId', verifyJWT, validate({ params: teacherIdParam }), getCoursesByTeacher);
router.get('/:id', verifyJWT, validate({ params: idParam }), getCourseById);
router.get('/:id/students', verifyJWT, isTeacherOrAdmin, validate({ params: idParam }), getCourseStudents);

router.post('/', verifyJWT, isAdmin, validate({ body: courseCreateSchema }), createCourse);
router.patch('/:id/assign-teacher', verifyJWT, isAdmin, validate({ params: idParam, body: assignTeacherSchema }), assignTeacherToCourse);
router.patch('/:id/remove-teacher', verifyJWT, isAdmin, validate({ params: idParam }), removeTeacherFromCourse);
router.delete('/:id', verifyJWT, isAdmin, validate({ params: idParam }), deleteCourse);

router.put('/:id', verifyJWT, isTeacherOrAdmin, validate({ params: idParam, body: courseUpdateSchema }), updateCourse);

export default router;
