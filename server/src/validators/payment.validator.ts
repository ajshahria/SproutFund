import { z } from 'zod';
import { PACKAGES } from '../constants/packages';

export const checkoutSchema = z.object({ packageId: z.enum(PACKAGES.map((p) => p.id)) });
export const confirmSchema = z.object({ sessionId: z.string().regex(/^cs_\w{1,250}$/, 'Not a valid session ID') });

export type PackageId = z.infer<typeof checkoutSchema>['packageId'];
