import express from 'express';
import { 
    generateExam, 
    getExam, 
    submitExam, 
    getExamResults, 
    getMyExamResult 
} from '../Controllers/exam.controller.js';
import { isAuthenticated } from '../middlewares/auth.middleware.js';
import { validateObjectIdParam } from '../middlewares/validateObjectId.js';
import { requireFields } from '../middlewares/validateRequest.js';
import { isTeacherOrAdmin } from '../middlewares/teacher.middleware.js';

const router = express.Router();

// POST /api/v1/exam/generate - Generate exam questions (Teacher/Admin)
router.post('/generate', isAuthenticated, isTeacherOrAdmin, generateExam);

// GET /api/v1/exam/:examId - Get exam for student to take (Student)
router.get('/:examId', isAuthenticated, validateObjectIdParam('examId'), getExam);

// POST /api/v1/exam/:examId/submit - Submit exam answers (Student)
router.post('/:examId/submit', isAuthenticated, validateObjectIdParam('examId'), (req,res,next)=>{ if(!Array.isArray(req.body?.answers)) return res.status(400).json({statusCode:400,success:false,message:'answers array is required',data:null,errors:[]}); next(); }, submitExam);

// GET /api/v1/exam/:examId/results - Get all results for an exam (Teacher/Admin)
router.get('/:examId/results', isAuthenticated, isTeacherOrAdmin, validateObjectIdParam('examId'), getExamResults);

// GET /api/v1/exam/:examId/my-result - Get student's own result (Student)
router.get('/:examId/my-result', isAuthenticated, validateObjectIdParam('examId'), getMyExamResult);

export default router;
