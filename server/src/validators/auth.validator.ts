import { z } from 'zod';

export const sessionSchema = z.object({
  idToken: z.string().min(1),
  role: z.enum(['supporter', 'creator']).optional(), // admins come only from the seed script
  display_name: z.string().trim().max(80).optional(),
  photo_url: z.url({ protocol: /^https?$/ }).or(z.literal('')).optional(),
});

export type SessionInput = z.infer<typeof sessionSchema>;
