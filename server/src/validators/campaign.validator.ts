import { z } from 'zod';
import { requestId } from './requestId';

const category = z.enum(['Technology', 'Art', 'Community', 'Health', 'Education', 'Environment']);
const title = z.string().trim().min(1).max(120);
const text = z.string().trim().min(1);

export const createCampaignSchema = z
  .object({
    campaign_title: title,
    campaign_story: text,
    category,
    funding_goal: z.int().min(1),
    minimum_contribution: z.int().min(1),
    deadline: z.iso.datetime({ offset: true }).or(z.iso.date()).pipe(z.coerce.date()),
    reward_info: text,
    campaign_image_url: z.url({ protocol: /^https?$/ }),
    request_id: requestId,
  })
  .refine((c) => c.deadline > new Date(), { path: ['deadline'], message: 'Must be in the future' })
  .refine((c) => c.minimum_contribution <= c.funding_goal, {
    path: ['minimum_contribution'],
    message: 'Cannot be more than the funding goal',
  });

export const updateCampaignSchema = z
  .object({ campaign_title: title, campaign_story: text, reward_info: text })
  .partial()
  .refine((c) => Object.keys(c).length > 0, 'Send a title, story or reward to update');

export type CreateCampaignInput = z.infer<typeof createCampaignSchema>;
export type UpdateCampaignInput = z.infer<typeof updateCampaignSchema>;

export const listCampaignsSchema = z.object({
  search: z.string().trim().max(100).regex(/^[^\0]*$/, 'Not a valid search').optional(), // MongoDB refuses \0 in a pattern
  category: category.optional(),
  minGoal: z.coerce.number().int().min(0).optional(),
  maxGoal: z.coerce.number().int().min(0).optional(),
  deadlineBefore: z.coerce.date().optional(),
  sort: z.enum(['newest', 'ending_soon', 'most_funded', 'goal_low', 'goal_high']).default('newest'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
});

export const allCampaignsSchema = z.object({
  status: z.enum(['pending', 'approved', 'rejected', 'suspended']).optional(),
});

export type ListCampaignsQuery = z.infer<typeof listCampaignsSchema>;
export type AllCampaignsQuery = z.infer<typeof allCampaignsSchema>;

export const campaignStatusSchema = z.object({ status: z.enum(['approved', 'rejected', 'suspended']) });

export type NewCampaignStatus = z.infer<typeof campaignStatusSchema>['status'];
