import { z } from 'zod';

export const userRoleSchema = z.object({ role: z.enum(['supporter', 'creator', 'admin']) });
export const userStatusSchema = z.object({ status: z.enum(['active', 'suspended']) });

export type NewUserRole = z.infer<typeof userRoleSchema>['role'];
export type NewUserStatus = z.infer<typeof userStatusSchema>['status'];
