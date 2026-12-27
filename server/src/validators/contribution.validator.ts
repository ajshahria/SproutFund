import { z } from 'zod';
import { requestId } from './requestId';

export const createContributionSchema = z.object({
  campaign_id: z.string().regex(/^[0-9a-f]{24}$/i, 'Not a valid campaign ID'),
  contribution_amount: z.int().min(1),
  request_id: requestId,
});

export const myContributionsSchema = z.object({
  status: z.enum(['pending', 'approved', 'rejected', 'refunded']).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export type CreateContributionInput = z.infer<typeof createContributionSchema>;
export type MyContributionsQuery = z.infer<typeof myContributionsSchema>;
