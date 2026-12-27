import { execFileSync } from 'node:child_process';
import { expect, test } from 'vitest';

// Vercel cannot require() an ES module, even though newer Node versions can. This flag turns that off here too.
const load = (name: string) =>
  execFileSync(process.execPath, ['--no-experimental-require-module', '-e', `require('${name}')`], { stdio: 'pipe' });

test.each(['firebase-admin/app', 'firebase-admin/auth', 'express-rate-limit', 'helmet', 'mongoose', 'nodemailer', 'stripe', 'zod'])(
  '%s loads the way Vercel loads it',
  (name) => {
    expect(() => load(name)).not.toThrow();
  },
);
