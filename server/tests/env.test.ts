import { expect, test } from 'vitest';
import { loadEnv } from '../src/config/env';

const complete = {
  MONGODB_URI: 'a', JWT_SECRET: 'b', CLIENT_URL: 'c', FIREBASE_SERVICE_ACCOUNT_BASE64: 'd',
  STRIPE_SECRET_KEY: 'e', EMAIL_USER: 'f', EMAIL_APP_PASSWORD: 'g', ADMIN_EMAIL: 'h', ADMIN_PASSWORD: 'i',
};

test('returns every variable when all are set', () => {
  expect(loadEnv(complete)).toEqual(complete);
});

test('names every missing or blank variable', () => {
  expect(() => loadEnv({ ...complete, JWT_SECRET: undefined, EMAIL_USER: ' ' }))
    .toThrow('Missing environment variables: JWT_SECRET, EMAIL_USER');
});
