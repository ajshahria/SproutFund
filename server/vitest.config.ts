import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    setupFiles: ['tests/setup.ts'],
    // Fake values, so tests never use the real .env
    env: {
      MONGODB_URI: 'mongodb://127.0.0.1:1/unused',
      JWT_SECRET: 'test-secret',
      CLIENT_URL: 'http://localhost:3000',
      FIREBASE_SERVICE_ACCOUNT_BASE64: 'e30=',
      STRIPE_SECRET_KEY: 'sk_test_unused',
      STRIPE_WEBHOOK_SECRET: 'whsec_test',
      EMAIL_USER: 'test@example.com',
      EMAIL_APP_PASSWORD: 'unused',
      ADMIN_EMAIL: 'admin@example.com',
      ADMIN_PASSWORD: 'unused',
    },
    hookTimeout: 120_000,
    testTimeout: 20_000,
  },
});
