import { z } from 'zod';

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
