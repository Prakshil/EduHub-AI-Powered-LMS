import mongoose from 'mongoose';

const webhookEventSchema = new mongoose.Schema({
  eventId: { type: String, required: true, unique: true, index: true },
  type: { type: String, required: true, index: true },
  status: { type: String, enum: ['received', 'processed', 'ignored', 'failed'], default: 'received', index: true },
  payload: { type: mongoose.Schema.Types.Mixed },
  error: { type: String },
  processedAt: { type: Date },
}, { timestamps: true });

export default mongoose.model('WebhookEvent', webhookEventSchema);