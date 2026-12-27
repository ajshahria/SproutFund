import jwt from 'jsonwebtoken';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, expect, test, vi } from 'vitest';
import app from '../src/app';
import { env } from '../src/config/env';
import { SignupGrant } from '../src/models/SignupGrant';
import { User } from '../src/models/User';

// Stands in for Google's servers: the "token" is the JSON of its own claims
vi.mock('../src/config/firebase', () => ({
  firebaseAuth: () => ({
    verifyIdToken: async (token: string) => {
      if (token === 'outage') throw Object.assign(new Error('down'), { code: 'auth/internal-error' });
      if (!token.startsWith('{')) throw Object.assign(new Error('bad'), { code: 'auth/argument-error' });
      return JSON.parse(token);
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

beforeEach(() => Promise.all([User.deleteMany({}), SignupGrant.deleteMany({})]));

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

const rina = {
  uid: 'uid-rina', email: 'Rina@Example.com', email_verified: true, name: 'Rina Das', picture: 'https://example.com/r.jpg',
};
const post = (body: object) => request(app).post('/api/v1/auth/session').send(body);
const login = (claims: object, extra: object = {}) => post({ idToken: JSON.stringify(claims), ...extra });

test('a new user without a role is asked for one and is not created', async () => {
  const res = await login(rina);
  expect(res.status).toBe(200);
  expect(res.body).toEqual({ data: { needsRole: true } });
  expect(await User.countDocuments()).toBe(0);
});

test.each([['supporter', 50], ['creator', 20]])('a new %s gets %i credits', async (role, credits) => {
  const res = await login(rina, { role });
  expect(res.status).toBe(200);
  expect(res.body.data.user).toMatchObject({
    user_email: 'rina@example.com', display_name: 'Rina Das', photo_url: rina.picture, role, credits, status: 'active',
  });
  expect(await SignupGrant.findOne().lean()).toMatchObject({ email: 'rina@example.com', credits });
});

test('the access token identifies the user and lasts 7 days', async () => {
  const { body } = await login(rina, { role: 'supporter' });
  const payload = jwt.verify(body.data.token, env.JWT_SECRET) as jwt.JwtPayload;
  expect(payload.sub).toBe(body.data.user._id);
  expect(payload.exp! - payload.iat!).toBe(7 * 24 * 60 * 60);
});

test('a second login gives no credits and ignores a different role', async () => {
  await login(rina, { role: 'supporter' });
  const res = await login(rina, { role: 'creator' });
  expect(res.body.data.user).toMatchObject({ role: 'supporter', credits: 50 });
  expect(await User.countDocuments()).toBe(1);
});

test('two sign-ups at the same moment create one user with one grant', async () => {
  const results = await Promise.all([1, 2, 3].map(() => login(rina, { role: 'supporter' })));
  expect(results.map((r) => r.status)).toEqual([200, 200, 200]);
  expect(await User.find().lean()).toMatchObject([{ credits: 50 }]);
  expect(await SignupGrant.countDocuments()).toBe(1);
});

test('a removed user who registers again gets no new credits', async () => {
  await login(rina, { role: 'supporter' });
  await User.deleteMany({});
  const res = await login({ ...rina, uid: 'uid-rina-2' }, { role: 'creator' });
  expect(res.body.data.user).toMatchObject({ role: 'creator', credits: 0 });
});

test('an email that belongs to another account returns 409', async () => {
  await login(rina, { role: 'supporter' });
  const res = await login({ ...rina, uid: 'someone-else' }, { role: 'supporter' });
  expect(res.status).toBe(409);
  expect(res.body.code).toBe('EMAIL_IN_USE');
});

test.each([['without a role', {}], ['with a role', { role: 'supporter' }]])(
  'a new user %s must verify their email first',
  async (_name, extra) => {
    const res = await login({ ...rina, email_verified: false }, extra);
    expect(res.status).toBe(403);
    expect(res.body.code).toBe('EMAIL_NOT_VERIFIED');
    expect(await User.countDocuments()).toBe(0);
    expect(await SignupGrant.countDocuments()).toBe(0);
  },
);

test('verifying the email afterwards creates the account with its credits', async () => {
  await login({ ...rina, email_verified: false }, { role: 'supporter' });
  const res = await login(rina, { role: 'supporter' });
  expect(res.status).toBe(200);
  expect(res.body.data.user).toMatchObject({ role: 'supporter', credits: 50 });
});

test('someone who already has an account can log in with an unverified email', async () => {
  await login(rina, { role: 'supporter' });
  const res = await login({ ...rina, email_verified: false });
  expect(res.status).toBe(200);
  expect(res.body.data.token).toBeTruthy();
});

test('name and photo from the form win over the Firebase profile', async () => {
  const res = await login(rina, { role: 'supporter', display_name: ' Rina D. ', photo_url: 'https://i.ibb.co/x/r.png' });
  expect(res.body.data.user).toMatchObject({ display_name: 'Rina D.', photo_url: 'https://i.ibb.co/x/r.png' });
});

test('a Firebase name made only of spaces falls back to the email', async () => {
  const res = await login({ ...rina, name: '   ' }, { role: 'supporter' });
  expect(res.status).toBe(200);
  expect(res.body.data.user.display_name).toBe('Rina');
});

test('email and credits in the body are ignored', async () => {
  const res = await login(rina, { role: 'supporter', user_email: 'boss@example.com', credits: 9999 });
  expect(res.body.data.user).toMatchObject({ user_email: 'rina@example.com', credits: 50 });
});

test.each([
  ['the admin role', { role: 'admin' }],
  ['a script URL as photo', { role: 'supporter', photo_url: 'javascript:alert(1)' }],
])('%s is rejected with 400', async (_name, extra) => {
  const res = await login(rina, extra);
  expect(res.status).toBe(400);
  expect(await User.countDocuments()).toBe(0);
});

test('a missing idToken returns 400', async () => {
  expect((await post({ role: 'supporter' })).status).toBe(400);
});

test('an invalid Firebase token returns 401', async () => {
  const res = await post({ idToken: 'garbage', role: 'supporter' });
  expect(res.status).toBe(401);
  expect(res.body.code).toBe('INVALID_TOKEN');
});

test('a Firebase outage is not reported as a bad token', async () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => {});
  expect((await post({ idToken: 'outage' })).status).toBe(500);
  log.mockRestore();
});
