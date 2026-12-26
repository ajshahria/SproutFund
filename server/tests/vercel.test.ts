import request from 'supertest';
import { expect, test, vi } from 'vitest';
import app from '../src/app';
import { useDatabase } from './helpers';

vi.hoisted(() => { process.env.VERCEL = '1'; });
useDatabase();

const post = (from: string) => request(app).post('/api/v1/auth/session').set('X-Forwarded-For', from).send({});

test('on Vercel each visitor has their own limit', async () => {
  for (let i = 0; i < 30; i++) await post('203.0.113.1');
  expect((await post('203.0.113.1')).status).toBe(429);
  expect((await post('203.0.113.2')).status).toBe(400);
});
