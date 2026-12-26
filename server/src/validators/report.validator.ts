import { z } from 'zod';

export const createReportSchema = z.object({
  campaign_id: z.string().regex(/^[0-9a-f]{24}$/i, 'Not a valid campaign ID'),
  reason: z.string().trim().min(1).max(500),
});

export const reportStatusSchema = z.object({ status: z.enum(['resolved', 'dismissed']) });

export type CreateReportInput = z.infer<typeof createReportSchema>;
export type NewReportStatus = z.infer<typeof reportStatusSchema>['status'];
