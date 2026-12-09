import dotenv from 'dotenv';
import mongoose from 'mongoose';
import ConnectDB from '../../Config/dbConnect.js';
import User from '../../Models/user.model.js';
import Course from '../../Models/Course.model.js';
import Enrollment from '../../Models/Enrollment.model.js';
import AuditLog from '../../Models/auditLog.model.js';
import WebhookEvent from '../../Models/webhookEvent.model.js';
import Notification from '../../Models/notification.model.js';

dotenv.config();

const run = async () => {
  await ConnectDB();
  const models = [User, Course, Enrollment, AuditLog, WebhookEvent, Notification];
  for (const model of models) {
    await model.syncIndexes();
    console.log(`synced indexes for ${model.modelName}`);
  }
  await mongoose.disconnect();
  console.log('Index sync complete');
};

run().catch((err) => {
  console.error('Index sync failed:', err);
  process.exit(1);
});