import { MongoMemoryReplSet } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { afterAll, beforeAll, beforeEach, expect, test, vi } from 'vitest';
import { env } from '../src/config/env';
import { Campaign } from '../src/models/Campaign';
import { SignupGrant } from '../src/models/SignupGrant';
import { User } from '../src/models/User';
import { seed } from '../src/scripts/seed';

const accounts = vi.hoisted(() => new Map<string, { uid: string; password: string }>());

// Stands in for Google's servers: accounts live in the map above
vi.mock('../src/config/firebase', () => ({
  firebaseAuth: () => ({
    getUserByEmail: async (email: string) => {
      const account = accounts.get(email);
      if (!account) throw Object.assign(new Error('none'), { code: 'auth/user-not-found' });
      return account;
    },
    createUser: async ({ email, password }: { email: string; password: string }) => {
      const account = { uid: crypto.randomUUID(), password };
      accounts.set(email, account);
      return account;
    },
    updateUser: async (uid: string, { password }: { password: string }) => {
      const account = [...accounts.values()].find((a) => a.uid === uid)!;
      account.password = password;
      return account;
    },
  }),
}));

let mongo: MongoMemoryReplSet;

beforeAll(async () => {
  mongo = await MongoMemoryReplSet.create();
  env.MONGODB_URI = mongo.getUri('test');
  await mongoose.connect(env.MONGODB_URI);
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
});

beforeEach(async () => {
  accounts.clear();
  await Promise.all([User.deleteMany({}), SignupGrant.deleteMany({}), Campaign.deleteMany({})]);
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

test('creates one admin, one supporter and one creator who can log in', async () => {
  await seed();
  const users = await User.find().sort('role').lean();
  expect(users.map((u) => [u.role, u.credits])).toEqual([['admin', 0], ['creator', 20], ['supporter', 50]]);
  expect(users[0].user_email).toBe(env.ADMIN_EMAIL);
  for (const user of users) {
    expect(accounts.get(user.user_email)).toEqual({ uid: user.firebase_uid, password: env.ADMIN_PASSWORD });
  }
});

test('creates 8 campaigns with every status and both open and ended deadlines', async () => {
  await seed();
  const campaigns = await Campaign.find().lean();
  const creator = await User.findOne({ role: 'creator' }).lean();
  expect(campaigns).toHaveLength(8);
  expect(new Set(campaigns.map((c) => c.status))).toEqual(new Set(['approved', 'pending', 'rejected', 'suspended']));
  expect(campaigns.some((c) => c.deadline < new Date())).toBe(true);
  expect(campaigns.filter((c) => c.status === 'approved' && c.deadline > new Date()).length).toBeGreaterThanOrEqual(3);
  expect(campaigns.every((c) => c.creator_email === creator!.user_email)).toBe(true);
});

test('running it again adds nothing and keeps later changes', async () => {
  await seed();
  await User.updateOne({ role: 'supporter' }, { credits: 5 });
  const edited = await Campaign.findOneAndUpdate({ status: 'pending' }, { status: 'approved', amount_raised: 40 });
  await seed();
  expect(await User.countDocuments()).toBe(3);
  expect(await Campaign.countDocuments()).toBe(8);
  expect((await User.findOne({ role: 'supporter' }))!.credits).toBe(5);
  expect(await Campaign.findById(edited!._id).lean()).toMatchObject({ status: 'approved', amount_raised: 40 });
});

test('takes over an admin email that was already registered as a supporter', async () => {
  accounts.set(env.ADMIN_EMAIL, { uid: 'uid-early', password: 'someone-elses' });
  await User.create({ firebase_uid: 'uid-early', display_name: 'Early', user_email: env.ADMIN_EMAIL, role: 'supporter' });
  await seed();
  expect(await User.findOne({ user_email: env.ADMIN_EMAIL }).lean()).toMatchObject({ role: 'admin' });
  expect(accounts.get(env.ADMIN_EMAIL)!.password).toBe(env.ADMIN_PASSWORD);
});

test('reconnects a user whose Firebase account was recreated', async () => {
  await seed();
  accounts.clear();
  await seed();
  expect(await User.countDocuments()).toBe(3);
  for (const user of await User.find().lean()) expect(accounts.get(user.user_email)!.uid).toBe(user.firebase_uid);
});
