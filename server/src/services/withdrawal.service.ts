import mongoose from 'mongoose';
import { CREDITS_PER_USD, MIN_WITHDRAWAL_CREDITS } from '../constants/credits';
import { User } from '../models/User';
import { Withdrawal } from '../models/Withdrawal';
import { AppError } from '../utils/AppError';
import type { CreateWithdrawalInput, MyWithdrawalsQuery } from '../validators/withdrawal.validator';

interface Creator {
  user_email: string;
  display_name: string;
  status: 'active' | 'suspended';
}

export async function requestWithdrawal(input: CreateWithdrawalInput, creator: Creator) {
  if (creator.status === 'suspended') {
    throw new AppError(403, 'Your account is suspended, so you cannot withdraw', 'ACCOUNT_SUSPENDED');
  }
  const { withdrawal_credit, payment_system, account_number } = input;

  return mongoose.connection.transaction(async (session) => {
    // Available credits must reach the 200 threshold and cover this request
    const { matchedCount } = await User.updateOne(
      {
        user_email: creator.user_email,
        $expr: {
          $gte: [
            { $subtract: ['$raised_credits', '$reserved_credits'] },
            Math.max(MIN_WITHDRAWAL_CREDITS, withdrawal_credit),
          ],
        },
      },
      { $inc: { reserved_credits: withdrawal_credit } },
      { session },
    );
    if (matchedCount === 0) {
      throw new AppError(
        409,
        `You need at least ${MIN_WITHDRAWAL_CREDITS} available raised credits, and enough to cover the request`,
        'INSUFFICIENT_CREDITS',
      );
    }
    const [withdrawal] = await Withdrawal.create(
      [{
        creator_email: creator.user_email,
        creator_name: creator.display_name,
        withdrawal_credit,
        withdrawal_amount: withdrawal_credit / CREDITS_PER_USD,
        payment_system,
        account_number,
      }],
      { session },
    );
    return withdrawal;
  });
}

export const listCreatorWithdrawals = (creatorEmail: string, { status }: MyWithdrawalsQuery) =>
  Withdrawal.find({ creator_email: creatorEmail, ...(status && { status }) }).sort({ withdraw_date: -1 });

export const listPendingWithdrawals = () => Withdrawal.find({ status: 'pending' }).sort({ withdraw_date: 1 });
