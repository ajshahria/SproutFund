import { Schema, model } from 'mongoose';

const userSchema = new Schema({
  firebase_uid: { type: String, required: true, unique: true },
  display_name: { type: String, required: true, trim: true },
  user_email: { type: String, required: true, unique: true, lowercase: true },
  photo_url: { type: String, default: '' },
  role: { type: String, enum: ['supporter', 'creator', 'admin'], required: true },
  status: { type: String, enum: ['active', 'suspended'], default: 'active' },
  credits: { type: Number, default: 0, min: 0 },          // spendable
  raised_credits: { type: Number, default: 0, min: 0 },   // earned by a creator
  reserved_credits: { type: Number, default: 0, min: 0 }, // in pending withdrawals
}, { timestamps: true });

export const User = model('User', userSchema);
