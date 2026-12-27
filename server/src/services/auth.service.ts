import type { DecodedIdToken } from 'firebase-admin/auth';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { env } from '../config/env';
import { firebaseAuth } from '../config/firebase';
import { SIGNUP_CREDITS } from '../constants/credits';
import { SignupGrant } from '../models/SignupGrant';
import { User } from '../models/User';
import { AppError } from '../utils/AppError';
import type { SessionInput } from '../validators/auth.validator';

interface NewUser {
  firebase_uid: string;
  user_email: string;
  display_name: string;
  photo_url?: string;
  role: 'supporter' | 'creator';
}

async function verifyFirebaseToken(idToken: string): Promise<DecodedIdToken> {
  try {
    return await firebaseAuth().verifyIdToken(idToken, true); // true: also refuse deleted or disabled accounts
  } catch (err) {
    const code = String((err as { code?: string }).code);
    if (code.startsWith('auth/') && code !== 'auth/internal-error') {
      throw new AppError(401, 'Your sign-in has expired. Please sign in again.', 'INVALID_TOKEN');
    }
    throw err; // a Firebase or setup problem, not a bad token
  }
}

/** Creates the user with signup credits, unless this email was already given credits. */
export async function createUser(input: NewUser) {
  try {
    return await mongoose.connection.transaction(async (session) => {
      const existing = await User.findOne({ firebase_uid: input.firebase_uid }).session(session);
      if (existing) return existing;

      const email = input.user_email.toLowerCase();
      let credits = 0;
      if (!(await SignupGrant.exists({ email }).session(session))) {
        credits = SIGNUP_CREDITS[input.role];
        await SignupGrant.create([{ email, credits }], { session });
      }
      const [user] = await User.create([{ ...input, credits }], { session });
      return user;
    });
  } catch (err) {
    if ((err as { code?: number }).code !== 11000) throw err;
    // Either a simultaneous sign-up of the same person won, or the email belongs to someone else
    const user = await User.findOne({ firebase_uid: input.firebase_uid });
    if (user) return user;
    throw new AppError(409, 'This email already belongs to another account', 'EMAIL_IN_USE');
  }
}

export async function createSession({ idToken, role, display_name, photo_url }: SessionInput) {
  const claims = await verifyFirebaseToken(idToken);

  let user = await User.findOne({ firebase_uid: claims.uid });
  if (!user) {
    if (!claims.email) throw new AppError(400, 'Your account needs an email address', 'EMAIL_REQUIRED');
    // Otherwise made-up addresses would each earn signup credits
    if (!claims.email_verified) throw new AppError(403, 'Verify your email address first', 'EMAIL_NOT_VERIFIED');
    if (!role) return { needsRole: true };
    user = await createUser({
      firebase_uid: claims.uid,
      user_email: claims.email,
      display_name: display_name || claims.name?.trim() || claims.email.split('@')[0],
      photo_url: photo_url || claims.picture,
      role,
    });
  }

  const token = jwt.sign({}, env.JWT_SECRET, { subject: user.id, expiresIn: '7d' });
  return { token, user };
}
