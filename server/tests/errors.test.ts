import express from 'express';
import request from 'supertest';
import { expect, test, vi } from 'vitest';
import { z } from 'zod';
import app from '../src/app';
import { errorHandler } from '../src/middleware/errorHandler';
import { validate } from '../src/middleware/validate';
import { AppError } from '../src/utils/AppError';

const demo = express();
demo.use(express.json());
demo.get('/conflict', () => { throw new AppError(409, 'Not enough credits', 'INSUFFICIENT_CREDITS'); });
demo.get('/crash', async () => { throw new Error('secret detail'); });
demo.post('/validated', validate(z.object({ amount: z.number() })), (req, res) => { res.json(req.body); });
demo.use(errorHandler);

test('unknown routes return a 404 in the error contract', async () => {
  const res = await request(app).get('/nope');
  expect(res.status).toBe(404);
  expect(res.body).toEqual({ message: 'Route not found', code: 'NOT_FOUND' });
});

test('only the client URL is allowed by CORS', async () => {
  const res = await request(app).get('/nope').set('Origin', 'https://evil.example');
  expect(res.headers['access-control-allow-origin']).toBe('http://localhost:3000');
});

test('AppError keeps its status, message and code', async () => {
  const res = await request(demo).get('/conflict');
  expect(res.status).toBe(409);
  expect(res.body).toEqual({ message: 'Not enough credits', code: 'INSUFFICIENT_CREDITS' });
});

test('unexpected errors return 500 without leaking details', async () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => {});
  const res = await request(demo).get('/crash');
  expect(res.status).toBe(500);
  expect(res.body).toEqual({ message: 'Something went wrong', code: 'INTERNAL_ERROR' });
  log.mockRestore();
});

test('validate rejects a bad body with 400', async () => {
  const res = await request(demo).post('/validated').send({ amount: 'ten' });
  expect(res.status).toBe(400);
  expect(res.body.code).toBe('VALIDATION_ERROR');
  expect(res.body.message).toContain('amount');
});

test('validate passes on only the fields in the schema', async () => {
  const res = await request(demo).post('/validated').send({ amount: 5, role: 'admin' });
  expect(res.body).toEqual({ amount: 5 });
});

test('an unknown character set returns 400', async () => {
  const res = await request(demo).post('/validated').set('Content-Type', 'application/json; charset=foo').send('{}');
  expect([res.status, res.body.code]).toEqual([400, 'BAD_REQUEST']);
});

test('malformed JSON returns 400', async () => {
  const res = await request(demo).post('/validated').type('json').send('{bad');
  expect(res.status).toBe(400);
  expect(res.body.code).toBe('BAD_REQUEST');
});
