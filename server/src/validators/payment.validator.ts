import { z } from 'zod';
import { PACKAGES } from '../constants/packages';

export const checkoutSchema = z.object({ packageId: z.enum(PACKAGES.map((p) => p.id)) });

export type PackageId = z.infer<typeof checkoutSchema>['packageId'];
