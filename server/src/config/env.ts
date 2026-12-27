import { config } from 'dotenv';

config({ quiet: true });

const REQUIRED = [
  'MONGODB_URI',
  'JWT_SECRET',
  'CLIENT_URL',
  'FIREBASE_SERVICE_ACCOUNT_BASE64',
  'STRIPE_SECRET_KEY',
  'EMAIL_USER',
  'EMAIL_APP_PASSWORD',
  'ADMIN_EMAIL',
  'ADMIN_PASSWORD',
] as const;

type Env = Record<(typeof REQUIRED)[number] | 'STRIPE_WEBHOOK_SECRET', string>;

export function loadEnv(source: Record<string, string | undefined>): Env {
  const missing = REQUIRED.filter((name) => !source[name]?.trim());
  if (missing.length > 0) {
    throw new Error(`Missing environment variables: ${missing.join(', ')}. See .env.example.`);
  }
  return {
    ...(Object.fromEntries(REQUIRED.map((name) => [name, source[name]!.trim()])) as Env),
    // Only the payment webhook needs it, so the server can start without it
    STRIPE_WEBHOOK_SECRET: source.STRIPE_WEBHOOK_SECRET?.trim() ?? '',
  };
}

export const env = loadEnv(process.env);
