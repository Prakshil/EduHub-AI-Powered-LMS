import express from 'express';
import { 
    generateExam, 
    getExam, 
    submitExam, 
    getExamResults, 
    getMyExamResult 
} from '../Controllers/exam.controller.js';
import { isAuthenticated } from '../middlewares/auth.middleware.js';
import { isTeacherOrAdmin } from '../middlewares/teacher.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import { examIdParam, examSubmitSchema, examGenerateSchema } from '../validation/resources.schema.js';

const router = express.Router();

router.post('/generate', isAuthenticated, isTeacherOrAdmin, validate({ body: examGenerateSchema }), generateExam);
router.get('/:examId', isAuthenticated, validate({ params: examIdParam }), getExam);
router.post('/:examId/submit', isAuthenticated, validate({ params: examIdParam, body: examSubmitSchema }), submitExam);
router.get('/:examId/results', isAuthenticated, isTeacherOrAdmin, validate({ params: examIdParam }), getExamResults);
router.get('/:examId/my-result', isAuthenticated, validate({ params: examIdParam }), getMyExamResult);

export default router;
