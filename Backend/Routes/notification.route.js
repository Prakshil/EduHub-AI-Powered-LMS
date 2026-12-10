import express from 'express';
import { cacheGet } from '../middlewares/cache.middleware.js';
import { isAuthenticated } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import { idParam, paginationSchema } from '../validation/resources.schema.js';
import { getMyNotifications, markNotificationRead, markAllNotificationsRead } from '../Controllers/notification.controller.js';

const router = express.Router();
router.use(isAuthenticated);
router.get('/', cacheGet(15), validate({ query: paginationSchema }), getMyNotifications);
router.patch('/read-all', markAllNotificationsRead);
router.patch('/:id/read', validate({ params: idParam }), markNotificationRead);
export default router;