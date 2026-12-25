import { Schema, model } from 'mongoose';

const notificationSchema = new Schema({
  message: { type: String, required: true },
  toEmail: { type: String, required: true, lowercase: true },
  actionRoute: { type: String, required: true },
  time: { type: Date, default: Date.now },
  is_read: { type: Boolean, default: false },
});

notificationSchema.index({ toEmail: 1, time: -1 });

export const Notification = model('Notification', notificationSchema);
