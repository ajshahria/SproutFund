import { z } from 'zod';
import { WITHDRAWAL_STEP } from '../constants/credits';
import { requestId } from './requestId';

export const createWithdrawalSchema = z.object({
  withdrawal_credit: z.int().min(WITHDRAWAL_STEP).multipleOf(WITHDRAWAL_STEP, `Must be a multiple of ${WITHDRAWAL_STEP}`),
  payment_system: z.enum(['Stripe', 'Bkash', 'Rocket', 'Nagad']),
  account_number: z.string().trim().min(1).max(50),
  request_id: requestId,
});

export const myWithdrawalsSchema = z.object({ status: z.enum(['pending', 'approved']).optional() });

export type CreateWithdrawalInput = z.infer<typeof createWithdrawalSchema>;
export type MyWithdrawalsQuery = z.infer<typeof myWithdrawalsSchema>;
