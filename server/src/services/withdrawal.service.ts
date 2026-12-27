import mongoose from 'mongoose';
import { CREDITS_PER_USD, MIN_WITHDRAWAL_CREDITS } from '../constants/credits';
import { User } from '../models/User';
import { Withdrawal } from '../models/Withdrawal';
import { AppError } from '../utils/AppError';
import type { CreateWithdrawalInput, MyWithdrawalsQuery } from '../validators/withdrawal.validator';
import { assignPayouts } from './campaign.service';
import { sendEmail } from './email.service';
import { notify } from './notification.service';

interface Creator {
  user_email: string;
  display_name: string;
}

export async function requestWithdrawal(input: CreateWithdrawalInput, creator: Creator) {
  const { withdrawal_credit, payment_system, account_number, request_id } = input;

  return mongoose.connection.transaction(async (session) => {
    // Writing to the creator makes a suspension or role change at the same moment conflict and retry
    const account = await User.findOneAndUpdate(
      { user_email: creator.user_email, role: 'creator' },
      { $set: { updatedAt: new Date() } },
      { returnDocument: 'after', session },
    );
    if (!account) throw new AppError(403, 'You do not have permission to do this', 'FORBIDDEN');
    if (account.status === 'suspended') {
      throw new AppError(403, 'Your account is suspended, so you cannot withdraw', 'ACCOUNT_SUSPENDED');
    }

    // The write above makes repeats wait for each other, so the first one is already saved here
    const repeat = request_id && (await Withdrawal.findOne({ creator_email: creator.user_email, request_id }).session(session));
    if (repeat) return repeat;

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
        request_id,
      }],
      { session },
    );
    return withdrawal;
  });
}

export const listCreatorWithdrawals = (creatorEmail: string, { status }: MyWithdrawalsQuery) =>
  Withdrawal.find({ creator_email: creatorEmail, ...(status && { status }) }).sort({ withdraw_date: -1 });

export const listPendingWithdrawals = () => Withdrawal.find({ status: 'pending' }).sort({ withdraw_date: 1 });

/** Payment Success: records the payout and deducts the reserved credits. No real money moves. */
export async function approveWithdrawal(id: string) {
  const { withdrawal, message } = await mongoose.connection.transaction(async (session) => {
    // Only a pending withdrawal matches, so its credits are deducted once
    const withdrawal = await Withdrawal.findOneAndUpdate(
      { _id: id, status: 'pending' },
      { status: 'approved' },
      { returnDocument: 'after', session },
    );
    if (!withdrawal) {
      if (!(await Withdrawal.exists({ _id: id }).session(session))) {
        throw new AppError(404, 'Withdrawal not found', 'NOT_FOUND');
      }
      throw new AppError(409, 'This withdrawal was already approved', 'ALREADY_APPROVED');
    }

    const { creator_email, withdrawal_credit, withdrawal_amount } = withdrawal;
    const { matchedCount } = await User.updateOne(
      {
        user_email: creator_email,
        status: 'active',
        raised_credits: { $gte: withdrawal_credit },
        reserved_credits: { $gte: withdrawal_credit },
      },
      { $inc: { raised_credits: -withdrawal_credit, reserved_credits: -withdrawal_credit } },
      { session },
    );
    if (matchedCount === 0) {
      if (await User.exists({ user_email: creator_email, status: 'suspended' }).session(session)) {
        throw new AppError(409, 'This creator is suspended. Reactivate them before paying', 'CREATOR_SUSPENDED');
      }
      throw new AppError(409, 'The creator no longer has these credits', 'INSUFFICIENT_CREDITS');
    }
    await assignPayouts(creator_email, session);

    const message = `Your withdrawal of ${withdrawal_credit} credits ($${withdrawal_amount}) was approved.`;
    await notify({ message, toEmail: creator_email, actionRoute: '/dashboard/payment-history' }, session);
    return { withdrawal, message };
  });
  await sendEmail({ to: withdrawal.creator_email, subject: 'Withdrawal approved', html: `<p>${message}</p>` });
  return withdrawal;
}
