import { MongoMemoryReplSet } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, expect, test } from 'vitest';
import app from '../src/app';
import { env } from '../src/config/env';
import campaignRoutes from '../src/routes/campaigns.routes';

let mongo: MongoMemoryReplSet;

beforeAll(async () => {
  mongo = await MongoMemoryReplSet.create();
  env.MONGODB_URI = mongo.getUri('test');
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

const id = '64b000000000000000000001';

test.each([
  ['post', '/auth/session'],
  ['get', '/users/me'],
  ['get', '/users'],
  ['patch', `/users/${id}/role`],
  ['patch', `/users/${id}/status`],
  ['delete', `/users/${id}`],
  ['get', '/campaigns'],
  ['get', '/campaigns/top'],
  ['get', `/campaigns/${id}`],
  ['get', '/campaigns/mine'],
  ['get', '/campaigns/all'],
  ['post', '/campaigns'],
  ['patch', `/campaigns/${id}`],
  ['patch', `/campaigns/${id}/status`],
  ['delete', `/campaigns/${id}`],
  ['post', '/contributions'],
  ['get', '/contributions/mine'],
  ['get', '/contributions/review'],
  ['patch', `/contributions/${id}/approve`],
  ['patch', `/contributions/${id}/reject`],
  ['post', '/payments/checkout'],
  ['post', '/payments/confirm'],
  ['get', '/payments/mine'],
  ['post', '/withdrawals'],
  ['get', '/withdrawals/mine'],
  ['get', '/withdrawals/pending'],
  ['patch', `/withdrawals/${id}/approve`],
  ['get', '/notifications'],
  ['patch', '/notifications/read'],
  ['post', '/reports'],
  ['get', '/reports'],
  ['patch', `/reports/${id}`],
  ['get', '/stats/public'],
  ['get', '/stats/dashboard'],
] as const)('%s %s returns 501', async (method, path) => {
  const res = await request(app)[method](`/api/v1${path}`);
  expect(res.status).toBe(501);
  expect(res.body).toEqual({ message: 'Not implemented yet', code: 'NOT_IMPLEMENTED' });
});

test('named campaign routes come before /:id', () => {
  const gets = campaignRoutes.stack
    .filter((layer) => layer.route?.stack.some((handler) => handler.method === 'get'))
    .map((layer) => layer.route!.path);
  expect(gets.at(-1)).toBe('/:id');
  expect(gets).toEqual(expect.arrayContaining(['/top', '/mine', '/all']));
});
