import express from 'express';
import { 
    getAllUsers, 
    getUserById, 
    deleteUser, 
    getDashboardStats,
    updateUserRole,
    getAllStudents,
    getStudentById,
    deleteStudent
} from '../Controllers/admin.controller.js';
import { isAuthenticated } from '../middlewares/auth.middleware.js'; // already correct, no change needed
import { isAdmin } from '../middlewares/admin.middleware.js';
import { getAuditLogs } from '../Controllers/auditLog.controller.js';
import { validateObjectIdParam } from '../middlewares/validateObjectId.js';
import { requireFields } from '../middlewares/validateRequest.js';

const router = express.Router();

// All admin routes require authentication and admin privileges
router.use(isAuthenticated, isAdmin);

router.get('/stats', getDashboardStats);

// User management routes
router.get('/users', getAllUsers);
router.get('/users/:id', validateObjectIdParam('id'), getUserById);
router.delete('/users/:id', validateObjectIdParam('id'), deleteUser);
router.patch('/users/:id/role', validateObjectIdParam('id'), requireFields(['role']), updateUserRole);
router.get('/audit-logs', getAuditLogs);

// Student management routes
router.get('/students', getAllStudents);
router.get('/students/:id', validateObjectIdParam('id'), getStudentById);
router.delete('/students/:id', validateObjectIdParam('id'), deleteStudent);

export default router;
