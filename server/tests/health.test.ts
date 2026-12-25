import { MongoMemoryReplSet } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, expect, test } from 'vitest';
import app from '../src/app';
import { connectDb } from '../src/config/db';
import { env } from '../src/config/env';

let mongo: MongoMemoryReplSet;

beforeAll(async () => {
  mongo = await MongoMemoryReplSet.create();
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

test('health returns 503 when the database is unreachable', async () => {
  const res = await request(app).get('/api/v1/health');
  expect(res.status).toBe(503);
  expect(res.body).toEqual({ message: 'Database is not reachable', code: 'DATABASE_UNAVAILABLE' });
});

test('health recovers and reports the database as connected', async () => {
  env.MONGODB_URI = mongo.getUri('test');
  const res = await request(app).get('/api/v1/health');
  expect(res.status).toBe(200);
  expect(res.body).toEqual({ data: { status: 'ok', database: 'connected' } });
});

test('simultaneous cold calls share one connection', async () => {
  await mongoose.disconnect();
  let opened = 0;
  mongoose.connection.on('connected', () => { opened += 1; });
  await Promise.all([connectDb(), connectDb(), connectDb()]);
  expect(opened).toBe(1);
  expect(mongoose.connection.readyState).toBe(1);
});
