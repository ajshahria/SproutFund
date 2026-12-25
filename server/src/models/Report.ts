import { Schema, model } from 'mongoose';

const reportSchema = new Schema({
  campaign_id: { type: Schema.Types.ObjectId, ref: 'Campaign', required: true },
  campaign_title: { type: String, required: true },
  creator_email: { type: String, required: true, lowercase: true },
  reporter_name: { type: String, required: true },
  reporter_email: { type: String, required: true, lowercase: true },
  reason: { type: String, required: true, maxlength: 500 },
  date: { type: Date, default: Date.now },
  status: { type: String, enum: ['open', 'resolved', 'dismissed'], default: 'open' },
});

reportSchema.index({ campaign_id: 1, reporter_email: 1 }, { unique: true });

export const Report = model('Report', reportSchema);
