import express from 'express';
import { cacheGet } from '../middlewares/cache.middleware.js';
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
import { isAdmin } from '../middlewares/admin.middleware.js';
import { isTeacherOrAdmin } from '../middlewares/teacher.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import { idParam, announcementCreateSchema, paginationSchema } from '../validation/resources.schema.js';

const router = express.Router();

router.get('/', cacheGet(30), verifyJWT, validate({ query: paginationSchema }), getAllAnnouncements);
router.get('/categories', verifyJWT, getCategories);
router.get('/unread-count', verifyJWT, getUnreadCount);
router.get('/my-announcements', verifyJWT, isTeacherOrAdmin, getMyAnnouncements);
router.get('/:id', verifyJWT, validate({ params: idParam }), getAnnouncementById);

router.post('/', verifyJWT, isTeacherOrAdmin, validate({ body: announcementCreateSchema }), createAnnouncement);
router.put('/:id', verifyJWT, isTeacherOrAdmin, validate({ params: idParam }), updateAnnouncement);
router.delete('/:id', verifyJWT, isTeacherOrAdmin, validate({ params: idParam }), deleteAnnouncement);

router.patch('/:id/toggle-pin', verifyJWT, isAdmin, validate({ params: idParam }), togglePin);

export default router;
