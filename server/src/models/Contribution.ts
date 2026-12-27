import { Schema, model } from 'mongoose';

const contributionSchema = new Schema({
  campaign_id: { type: Schema.Types.ObjectId, ref: 'Campaign', required: true },
  campaign_title: { type: String, required: true },
  contribution_amount: { type: Number, required: true, min: 1 },
  supporter_email: { type: String, required: true, lowercase: true },
  supporter_name: { type: String, required: true },
  creator_name: { type: String, required: true },
  creator_email: { type: String, required: true, lowercase: true },
  current_date: { type: Date, default: Date.now },
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected', 'refunded'],
    default: 'pending',
  },
  request_id: { type: String, select: false }, // from the website, so a repeated request is saved once
});

contributionSchema.index({ supporter_email: 1, current_date: -1 });
contributionSchema.index({ creator_email: 1, status: 1 });
contributionSchema.index({ campaign_id: 1, status: 1 });
contributionSchema.index({ supporter_email: 1, request_id: 1 }, { unique: true, partialFilterExpression: { request_id: { $type: 'string' } } });

export const Contribution = model('Contribution', contributionSchema);
