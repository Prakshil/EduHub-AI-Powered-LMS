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
// Admin: Get unassigned courses for assignment
import { isAuthenticated as verifyJWT } from '../middlewares/auth.middleware.js';
import { validateObjectIdParam } from '../middlewares/validateObjectId.js';
import { requireFields } from '../middlewares/validateRequest.js';
import mongoose from 'mongoose';
import ApiError from '../utils/ApiError.js';
import { isAdmin } from '../middlewares/admin.middleware.js';
import { isTeacherOrAdmin } from '../middlewares/teacher.middleware.js';

const router = express.Router();


router.get('/unassigned', verifyJWT, isAdmin, getUnassignedCourses);
// Public routes (authenticated users)
router.get('/', verifyJWT, getAllCourses);
router.get('/available', verifyJWT, getAvailableCourses);
router.get('/my-courses', verifyJWT, isTeacherOrAdmin, getCoursesByTeacher);
router.get('/teacher/:teacherId', verifyJWT, validateObjectIdParam('teacherId'), getCoursesByTeacher);
router.get('/:id', verifyJWT, validateObjectIdParam('id'), getCourseById);
router.get('/:id/students', verifyJWT, isTeacherOrAdmin, validateObjectIdParam('id'), getCourseStudents);

// Admin only routes
router.post(
  '/',
  verifyJWT,
  isAdmin,
  (req, res, next) => {
    const { subject, subjectCodeName, semester } = req.body || {};
    if (!semester) return res.status(400).json(new ApiError(400, 'semester is required'));
    if (!subject && !subjectCodeName) return res.status(400).json(new ApiError(400, 'subject or subjectCodeName is required'));
    if (subject && !mongoose.Types.ObjectId.isValid(subject)) return res.status(400).json(new ApiError(400, 'Invalid subject ID'));
    if (req.body.teacher && !mongoose.Types.ObjectId.isValid(req.body.teacher)) return res.status(400).json(new ApiError(400, 'Invalid teacher ID'));
    if (semester && !mongoose.Types.ObjectId.isValid(semester)) return res.status(400).json(new ApiError(400, 'Invalid semester ID'));
    next();
  },
  createCourse
);
router.patch('/:id/assign-teacher', verifyJWT, isAdmin, validateObjectIdParam('id'), requireFields(['teacherId']), (req,res,next)=>{ if(!mongoose.Types.ObjectId.isValid(req.body.teacherId)) return res.status(400).json(new ApiError(400,'Invalid teacherId')); next(); }, assignTeacherToCourse);
router.patch('/:id/remove-teacher', verifyJWT, isAdmin, validateObjectIdParam('id'), removeTeacherFromCourse);
router.delete('/:id', verifyJWT, isAdmin, validateObjectIdParam('id'), deleteCourse);

// Teacher or Admin routes
router.put('/:id', verifyJWT, isTeacherOrAdmin, validateObjectIdParam('id'), updateCourse);

export default router;

