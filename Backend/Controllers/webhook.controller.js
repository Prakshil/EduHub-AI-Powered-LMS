import WebhookEvent from '../Models/webhookEvent.model.js';
import ApiResponse from '../utils/ApiResponse.js';
import ApiError from '../utils/ApiError.js';
import { verifyClerkSvixSignature } from '../utils/verifyClerkWebhook.js';
import { upsertLocalUserFromClerk, markLocalUserDeletedByClerkId } from '../services/clerkUserSync.service.js';

export const handleClerkWebhook = async (req, res, next) => {
  try {
    const secret = (process.env.CLERK_WEBHOOK_SIGNING_SECRET || process.env.CLERK_WEBHOOK_SECRET);
    const rawPayload = Buffer.isBuffer(req.body) ? req.body.toString('utf8') : JSON.stringify(req.body || {});
    verifyClerkSvixSignature({ payload: rawPayload, headers: req.headers, secret });

    const event = JSON.parse(rawPayload);
    const eventId = req.headers['svix-id'] || event?.data?.id && `${event.type}:${event.data.id}:${event?.timestamp || ''}`;
    const type = event?.type;
    if (!eventId || !type) throw new ApiError(400, 'Invalid webhook payload');

    const existing = await WebhookEvent.findOne({ eventId }).lean();
    if (existing?.status === 'processed') {
      return res.status(200).json(new ApiResponse(200, { duplicate: true }, 'Webhook already processed'));
    }

    await WebhookEvent.updateOne(
      { eventId },
      { $setOnInsert: { eventId, type, payload: event, status: 'received' } },
      { upsert: true }
    );

    let result = null;
    if (type === 'user.created' || type === 'user.updated') {
      result = await upsertLocalUserFromClerk(event.data, { source: `webhook:${type}` });
    } else if (type === 'user.deleted') {
      const clerkId = event?.data?.id || event?.data?.user_id;
      result = await markLocalUserDeletedByClerkId(clerkId, { source: `webhook:${type}` });
    } else {
      await WebhookEvent.updateOne({ eventId }, { $set: { status: 'ignored', processedAt: new Date() } });
      return res.status(200).json(new ApiResponse(200, { ignored: true, type }, 'Webhook ignored'));
    }

    await WebhookEvent.updateOne(
      { eventId },
      { $set: { status: 'processed', processedAt: new Date(), error: null, payload: { type, dataId: event?.data?.id } } }
    );

    return res.status(200).json(new ApiResponse(200, { type, userId: result?._id || null }, 'Webhook processed'));
  } catch (error) {
    // If signature invalid, return 400. For other errors, 500.
    const msg = error?.message || 'Webhook processing failed';
    if (/signature|svix|Missing|Invalid webhook payload/i.test(msg)) {
      return next(new ApiError(400, msg));
    }
    return next(error);
  }
};