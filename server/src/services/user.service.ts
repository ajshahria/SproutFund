import mongoose, { type ClientSession } from 'mongoose';
import { firebaseAuth } from '../config/firebase';
import { Campaign } from '../models/Campaign';
import { Contribution } from '../models/Contribution';
import { User } from '../models/User';
import { Withdrawal } from '../models/Withdrawal';
import { AppError } from '../utils/AppError';
import type { NewUserRole, NewUserStatus } from '../validators/user.validator';
import { deleteCampaignInSession } from './campaign.service';

interface Admin {
  id: string;
  user_email: string;
}

const notFound = () => new AppError(404, 'User not found', 'NOT_FOUND');

function assertNotSelf(id: string, admin: Admin) {
  // Compared as ObjectIds, because one ID can be written in several ways
  if (mongoose.isValidObjectId(id) && new mongoose.Types.ObjectId(id).equals(admin.id)) {
    throw new AppError(409, 'You cannot change or remove your own account', 'OWN_ACCOUNT');
  }
}

/**
 * Checks again that the person making the change is still an admin.
 * Writing to them makes two admins who demote or remove each other at the same moment conflict,
 * so the second one is refused and an admin always remains.
 */
async function assertStillAdmin(admin: Admin, session: ClientSession) {
  const { matchedCount } = await User.updateOne(
    { _id: admin.id, role: 'admin' },
    { $set: { updatedAt: new Date() } },
    { session },
  );
  if (matchedCount === 0) throw new AppError(403, 'You do not have permission to do this', 'FORBIDDEN');
}

export const listUsers = () => User.find().sort({ createdAt: -1, _id: -1 });

export async function changeUserRole(id: string, role: NewUserRole, admin: Admin) {
  assertNotSelf(id, admin);
  return mongoose.connection.transaction(async (session) => {
    await assertStillAdmin(admin, session);
    const user = await User.findById(id).session(session);
    if (!user) throw notFound();
    if (user.role === 'creator' && role !== 'creator') {
      // Only a creator can review contributions, so their supporters' credits would be stuck
      const creator_email = user.user_email;
      if (await Campaign.exists({ creator_email }).session(session)) {
        throw new AppError(409, 'Delete this creator\'s campaigns before changing their role', 'CREATOR_HAS_CAMPAIGNS');
      }
      if (await Withdrawal.exists({ creator_email, status: 'pending' }).session(session)) {
        throw new AppError(409, 'This creator has a pending withdrawal. Approve it first', 'WITHDRAWAL_PENDING');
      }
    }
    user.role = role;
    return user.save({ session });
  });
}

export async function changeUserStatus(id: string, status: NewUserStatus, admin: Admin) {
  assertNotSelf(id, admin);
  const user = await User.findByIdAndUpdate(id, { status }, { returnDocument: 'after' });
  if (!user) throw notFound();
  return user;
}

async function deleteFirebaseAccount(uid: string) {
  try {
    await firebaseAuth().deleteUser(uid);
  } catch (err) {
    if ((err as { code?: string }).code !== 'auth/user-not-found') throw err;
  }
}

/** The signup grant stays, so registering again gives no new credits. */
export async function removeUser(id: string, admin: Admin) {
  assertNotSelf(id, admin);
  await mongoose.connection.transaction(async (session) => {
    await assertStillAdmin(admin, session);
    const user = await User.findById(id).session(session);
    if (!user) throw notFound();
    const email = user.user_email;

    for (const campaign of await Campaign.find({ creator_email: email }).session(session)) {
      await deleteCampaignInSession(campaign.id, { role: 'admin', user_email: admin.user_email }, session);
    }
    await Withdrawal.deleteMany({ creator_email: email, status: 'pending' }, { session });
    await Contribution.updateMany({ supporter_email: email, status: 'pending' }, { status: 'rejected' }, { session });
    await User.deleteOne({ _id: user._id }, { session });
    // Last, so a Firebase failure undoes everything above
    await deleteFirebaseAccount(user.firebase_uid);
  });
}
