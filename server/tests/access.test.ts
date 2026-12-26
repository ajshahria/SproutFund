import { readdirSync } from 'node:fs';
import type { Router } from 'express';
import jwt from 'jsonwebtoken';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, expect, test } from 'vitest';
import app from '../src/app';
import { env } from '../src/config/env';
import { User } from '../src/models/User';

let mongo: MongoMemoryReplSet;

beforeAll(async () => {
  mongo = await MongoMemoryReplSet.create();
  env.MONGODB_URI = mongo.getUri('test');
  await mongoose.connect(env.MONGODB_URI);
});

beforeEach(() => User.deleteMany({}));

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

const addUser = (role: string, extra: object = {}) =>
  User.create({ firebase_uid: `uid-${role}`, display_name: role, user_email: `${role}@example.com`, role, ...extra });
const tokenFor = (user: { id: string }, options: jwt.SignOptions = {}, secret = env.JWT_SECRET) =>
  jwt.sign({}, secret, { subject: user.id, expiresIn: '7d', ...options });
const me = (authorization?: string) => {
  const req = request(app).get('/api/v1/users/me');
  return authorization === undefined ? req : req.set('Authorization', authorization);
};

test('a valid token returns the current user', async () => {
  const user = await addUser('supporter', { credits: 50 });
  const res = await me(`Bearer ${tokenFor(user)}`);
  expect(res.status).toBe(200);
  expect(res.body.data).toMatchObject({ _id: user.id, user_email: 'supporter@example.com', role: 'supporter', credits: 50 });
});

test('missing, malformed, expired, forged and unsigned tokens return 401', async () => {
  const user = await addUser('admin');
  const unsigned = jwt.sign({}, '', { subject: user.id, algorithm: 'none' });
  const headers = [
    undefined, '', 'Bearer', 'Bearer garbage', tokenFor(user),
    `Bearer ${tokenFor(user, { expiresIn: -10 })}`, `Bearer ${tokenFor(user, {}, 'other-secret')}`, `Bearer ${unsigned}`,
  ];
  for (const header of headers) {
    const res = await me(header);
    expect([header, res.status, res.body.code]).toEqual([header, 401, 'UNAUTHORIZED']);
  }
});

test('a removed user is blocked even with a valid token', async () => {
  const user = await addUser('supporter');
  await User.deleteOne({ _id: user._id });
  expect((await me(`Bearer ${tokenFor(user)}`)).status).toBe(401);
});

test('a role change applies to the next request with the same token', async () => {
  const user = await addUser('supporter');
  const list = () => request(app).get('/api/v1/users').set('Authorization', `Bearer ${tokenFor(user)}`);
  const before = await list();
  expect(before.status).toBe(403);
  expect(before.body.code).toBe('FORBIDDEN');
  await User.updateOne({ _id: user._id }, { role: 'admin' });
  expect((await list()).status).toBe(200);
});

test('a suspended user can still sign in and see their account', async () => {
  const user = await addUser('creator', { status: 'suspended' });
  const res = await me(`Bearer ${tokenFor(user)}`);
  expect(res.status).toBe(200);
  expect(res.body.data.status).toBe('suspended');
});

// Method, path, roles allowed by the PRD
const id = '64b000000000000000000001';
const PRIVATE_ROUTES = [
  ['get', '/users/me', ['supporter', 'creator', 'admin']],
  ['get', '/users', ['admin']],
  ['patch', `/users/${id}/role`, ['admin']],
  ['patch', `/users/${id}/status`, ['admin']],
  ['delete', `/users/${id}`, ['admin']],
  ['get', '/campaigns/mine', ['creator']],
  ['get', '/campaigns/all', ['admin']],
  ['post', '/campaigns', ['creator']],
  ['patch', `/campaigns/${id}`, ['creator']],
  ['patch', `/campaigns/${id}/status`, ['admin']],
  ['delete', `/campaigns/${id}`, ['creator', 'admin']],
  ['post', '/contributions', ['supporter']],
  ['get', '/contributions/mine', ['supporter']],
  ['get', '/contributions/review', ['creator']],
  ['patch', `/contributions/${id}/approve`, ['creator']],
  ['patch', `/contributions/${id}/reject`, ['creator']],
  ['post', '/payments/checkout', ['supporter']],
  ['post', '/payments/confirm', ['supporter']],
  ['get', '/payments/mine', ['supporter']],
  ['post', '/withdrawals', ['creator']],
  ['get', '/withdrawals/mine', ['creator']],
  ['get', '/withdrawals/pending', ['admin']],
  ['patch', `/withdrawals/${id}/approve`, ['admin']],
  ['get', '/notifications', ['supporter', 'creator', 'admin']],
  ['patch', '/notifications/read', ['supporter', 'creator', 'admin']],
  ['post', '/reports', ['supporter', 'creator']],
  ['get', '/reports', ['admin']],
  ['patch', `/reports/${id}`, ['admin']],
  ['get', '/stats/dashboard', ['supporter', 'creator', 'admin']],
] as const;

test.each(PRIVATE_ROUTES)('%s %s only lets in %j', async (method, path, allowed) => {
  expect((await request(app)[method](`/api/v1${path}`)).status).toBe(401);
  for (const role of ['supporter', 'creator', 'admin'] as const) {
    const user = await addUser(role);
    const res = await request(app)[method](`/api/v1${path}`).set('Authorization', `Bearer ${tokenFor(user)}`);
    const isAllowed = (allowed as readonly string[]).includes(role);
    if (isAllowed) expect(res.status).not.toBe(403);
    else expect(res.status).toBe(403);
    expect(res.status).not.toBe(401);
  }
});

test('every route is either in the private list above or meant to be public', async () => {
  const publicRoutes = [
    'post /auth/session', 'get /campaigns', 'get /campaigns/top', 'get /campaigns/:id', 'get /health', 'get /stats/public',
  ];
  const routes: string[] = [];
  // Each file is named after the path it is mounted on
  for (const file of readdirSync('src/routes')) {
    const name = file.replace('.routes.ts', '');
    const { default: router } = (await import(`../src/routes/${name}.routes.ts`)) as { default: Router };
    for (const { route } of router.stack) {
      for (const { method } of route?.stack.slice(0, 1) ?? []) routes.push(`${method} /${name}${route!.path}`.replace(/\/$/, ''));
    }
  }
  const privateRoutes = PRIVATE_ROUTES.map(([method, path]) => `${method} ${path.replace(id, ':id')}`);
  expect(routes.sort()).toEqual([...publicRoutes, ...privateRoutes].sort());
});
