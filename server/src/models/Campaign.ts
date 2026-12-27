import { Schema, model } from 'mongoose';

const campaignSchema = new Schema({
  campaign_title: { type: String, required: true, trim: true, maxlength: 120 },
  campaign_story: { type: String, required: true },
  category: {
    type: String,
    enum: ['Technology', 'Art', 'Community', 'Health', 'Education', 'Environment'],
    required: true,
  },
  funding_goal: { type: Number, required: true, min: 1 },
  minimum_contribution: { type: Number, required: true, min: 1 },
  deadline: { type: Date, required: true },
  reward_info: { type: String, required: true },
  campaign_image_url: { type: String, required: true },
  creator_name: { type: String, required: true },
  creator_email: { type: String, required: true, lowercase: true },
  amount_raised: { type: Number, default: 0, min: 0 },
  withdrawn_credits: { type: Number, default: 0, min: 0, select: false }, // part of amount_raised already paid out
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected', 'suspended'],
    default: 'pending',
  },
  request_id: { type: String, select: false }, // from the website, so a repeated request is saved once
}, { timestamps: true });

campaignSchema.index({ status: 1, deadline: 1 });
campaignSchema.index({ status: 1, amount_raised: -1 });
campaignSchema.index({ creator_email: 1, deadline: -1 });
campaignSchema.index({ creator_email: 1, request_id: 1 }, { unique: true, partialFilterExpression: { request_id: { $type: 'string' } } });

export const Campaign = model('Campaign', campaignSchema);
