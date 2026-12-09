import express from 'express';
import { handleClerkWebhook } from '../Controllers/webhook.controller.js';
import { createRateLimiter } from '../middlewares/rateLimit.middleware.js';

const router = express.Router();
const webhookLimiter = createRateLimiter({ windowMs: 60 * 1000, max: 120, keyPrefix: 'webhook', message: 'Too many webhook requests.' });

router.post('/clerk', webhookLimiter, handleClerkWebhook);

export default router;