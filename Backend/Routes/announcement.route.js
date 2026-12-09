import express from 'express';
import {
    createAnnouncement,
    getAllAnnouncements,
    getAnnouncementById,
    updateAnnouncement,
    deleteAnnouncement,
    togglePin,
    getCategories,
    getMyAnnouncements,
    getUnreadCount,
} from '../Controllers/announcement.controller.js';
import { isAuthenticated as verifyJWT } from '../middlewares/auth.middleware.js';
import { validateObjectIdParam } from '../middlewares/validateObjectId.js';
import { requireFields } from '../middlewares/validateRequest.js';
import { isAdmin } from '../middlewares/admin.middleware.js';
import { isTeacherOrAdmin } from '../middlewares/teacher.middleware.js';

const router = express.Router();

// Public routes (authenticated users)
router.get('/', verifyJWT, getAllAnnouncements);
router.get('/categories', verifyJWT, getCategories);
router.get('/unread-count', verifyJWT, getUnreadCount);
router.get('/my-announcements', verifyJWT, isTeacherOrAdmin, getMyAnnouncements);
router.get('/:id', verifyJWT, validateObjectIdParam('id'), getAnnouncementById);

// Teacher/Admin routes
router.post('/', verifyJWT, isTeacherOrAdmin, requireFields(['title','content']), createAnnouncement);
router.put('/:id', verifyJWT, isTeacherOrAdmin, validateObjectIdParam('id'), updateAnnouncement);
router.delete('/:id', verifyJWT, isTeacherOrAdmin, validateObjectIdParam('id'), deleteAnnouncement);

// Admin only routes
router.patch('/:id/toggle-pin', verifyJWT, isAdmin, validateObjectIdParam('id'), togglePin);

export default router;

