import express from 'express';
import { 
    getAllUsers, 
    getUserById, 
    deleteUser, 
    getDashboardStats,
    updateUserRole,
  createUser,
    getAllStudents,
    getStudentById,
    deleteStudent
} from '../Controllers/admin.controller.js';
import { getAuditLogs } from '../Controllers/auditLog.controller.js';
import { isAuthenticated } from '../middlewares/auth.middleware.js';
import { isAdmin } from '../middlewares/admin.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import { adminUsersQuerySchema, adminUserIdParamSchema, updateRoleSchema, auditLogsQuerySchema } from '../validation/admin.schema.js';

const router = express.Router();

// All admin routes require authentication and admin privileges
router.use(isAuthenticated, isAdmin);

router.get('/stats', getDashboardStats);
router.get('/audit-logs', validate({ query: auditLogsQuerySchema }), getAuditLogs);

// User management routes
router.get('/users', validate({ query: adminUsersQuerySchema }), getAllUsers);
router.post('/users', createUser);
router.get('/users/:id', validate({ params: adminUserIdParamSchema }), getUserById);
router.delete('/users/:id', validate({ params: adminUserIdParamSchema }), deleteUser);
router.patch('/users/:id/role', validate({ params: adminUserIdParamSchema, body: updateRoleSchema }), updateUserRole);

// Student management routes
router.get('/students', validate({ query: adminUsersQuerySchema }), getAllStudents);
router.get('/students/:id', validate({ params: adminUserIdParamSchema }), getStudentById);
router.delete('/students/:id', validate({ params: adminUserIdParamSchema }), deleteStudent);

export default router;
