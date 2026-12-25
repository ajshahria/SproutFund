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
  ['get', '/campaigns'],
  ['get', '/campaigns/top'],
  ['get', `/campaigns/${id}`],
  ['get', '/stats/public'],
] as const)('public %s %s returns 501', async (method, path) => {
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
