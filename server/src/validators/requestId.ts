import { z } from 'zod';

/** Made up by the website for each new request. A repeat with the same ID is not saved again. */
export const requestId = z.string().regex(/^[\w-]{16,64}$/, 'Not a valid request ID').optional();
