import { expect, test } from 'vitest';
import request from 'supertest';
import app from '../src/app';
import { addUser, call, useDatabase } from './helpers';

useDatabase();

const post = (path: string, from = '203.0.113.1') =>
  request(app).post(`/api/v1${path}`).set('X-Forwarded-For', from).send({});

test.each([
  ['/auth/session', 30],
  ['/payments/checkout', 30],
  ['/reports', 30],
  ['/contributions', 100],
])('%s allows %i requests, then returns 429', async (path, limit) => {
  // Each request claims a new address, which must not help without a trusted proxy
  for (let i = 0; i < limit; i++) expect((await post(path, `203.0.113.${i}`)).status).not.toBe(429);
  const res = await post(path);
  expect(res.status).toBe(429);
  expect(res.body).toEqual({ message: 'Too many requests. Please wait a few minutes and try again.', code: 'RATE_LIMITED' });
});

test('reading lists is not limited, even after the limit is reached', async () => {
  const supporter = await addUser('supporter');
  while ((await post('/contributions')).status !== 429);
  for (let i = 0; i < 110; i++) expect((await call('get', '/contributions/mine', supporter)).status).toBe(200);
});

test('responses carry security headers and hide Express', async () => {
  const { headers } = await request(app).get('/api/v1/health');
  expect(headers['x-content-type-options']).toBe('nosniff');
  expect(headers['strict-transport-security']).toBeDefined();
  expect(headers['content-security-policy']).toBeDefined();
  expect(headers['x-powered-by']).toBeUndefined();
});

test('a browser on the client URL can still preflight and read a 429', async () => {
  const origin = 'http://localhost:3000';
  while ((await post('/reports')).status !== 429);
  const preflight = await request(app).options('/api/v1/reports').set({ Origin: origin, 'Access-Control-Request-Method': 'POST' });
  expect(preflight.status).toBe(204);
  expect((await post('/reports').set('Origin', origin)).headers['access-control-allow-origin']).toBe(origin);
});
