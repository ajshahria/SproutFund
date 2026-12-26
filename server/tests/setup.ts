import { vi } from 'vitest';

// Runs before every test file, so no test can send a real email
vi.mock('nodemailer', () => {
  const transport = { sendMail: vi.fn(async () => ({})) };
  return { default: { createTransport: vi.fn(() => transport) } };
});
