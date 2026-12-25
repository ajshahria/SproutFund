import jwt from 'jsonwebtoken';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach } from 'vitest';
import app from '../src/app';
import { env } from '../src/config/env';
import { Campaign } from '../src/models/Campaign';
import { User } from '../src/models/User';

/** Gives a test file its own database, emptied before each test. */
export function useDatabase() {
  let mongo: MongoMemoryReplSet;
  beforeAll(async () => {
    mongo = await MongoMemoryReplSet.create();
    env.MONGODB_URI = mongo.getUri('test');
    await mongoose.connect(env.MONGODB_URI);
    await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
  });
  beforeEach(async () => {
    await Promise.all(Object.values(mongoose.models).map((model) => model.deleteMany({})));
  });
  afterAll(async () => {
    await mongoose.disconnect();
    await mongo.stop();
  });
}

export const addUser = (role: string, name: string = role, extra: object = {}) =>
  User.create({ firebase_uid: `uid-${name}`, display_name: name, user_email: `${name}@example.com`, role, ...extra });

export const inDays = (days: number) => new Date(Date.now() + days * 24 * 60 * 60 * 1000);

export const addCampaign = (extra: object = {}) =>
  Campaign.create({
    campaign_title: 'Solar Lamps', campaign_story: 'Light for forty homes.', category: 'Technology',
    funding_goal: 1000, minimum_contribution: 10, deadline: inDays(30), reward_info: 'A photo update',
    campaign_image_url: 'https://example.com/solar.jpg', creator_name: 'creator', creator_email: 'creator@example.com',
    status: 'approved', ...extra,
  });

type Method = 'get' | 'post' | 'patch' | 'delete';

/** Calls the API, as the given user if there is one. */
export function call(method: Method, path: string, user?: { id: string } | null, body?: object) {
  const req = request(app)[method](`/api/v1${path}`);
  if (user) req.set('Authorization', `Bearer ${jwt.sign({}, env.JWT_SECRET, { subject: user.id })}`);
  return body ? req.send(body) : req;
}
