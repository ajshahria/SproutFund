import nodemailer from 'nodemailer';
import { env } from '../config/env';

interface EmailInput {
  to: string;
  subject: string;
  html: string;
}

const transport = nodemailer.createTransport({
  service: 'gmail',
  auth: { user: env.EMAIL_USER, pass: env.EMAIL_APP_PASSWORD },
  // The user's request waits for the email, so give up quickly
  connectionTimeout: 5000,
  greetingTimeout: 5000,
  socketTimeout: 10_000,
});

/** Use on any text a user wrote before putting it in `html`. */
export const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

const layout = (content: string) => `
<div style="max-width:560px;margin:0 auto;font-family:Arial,sans-serif;color:#0f172a">
  <h1 style="margin:0;padding:16px 24px;background:#0F766E;color:#ffffff;font-size:20px">SproutFund</h1>
  <div style="padding:24px;font-size:16px;line-height:1.5">
    ${content}
    <p style="margin-top:24px">
      <a href="${env.CLIENT_URL}/dashboard" style="display:inline-block;padding:10px 20px;background:#0F766E;color:#ffffff;text-decoration:none;border-radius:6px">Open your dashboard</a>
    </p>
  </div>
</div>`;

/** Never throws. Await it after the transaction commits, because Vercel can stop work after the response. */
export async function sendEmail({ to, subject, html }: EmailInput): Promise<void> {
  try {
    await transport.sendMail({
      from: { name: 'SproutFund', address: env.EMAIL_USER },
      to,
      subject,
      html: layout(html),
    });
  } catch (err) {
    // Not the full message, which can contain the recipient's address
    const { code, responseCode } = err as { code?: string; responseCode?: number };
    console.error(`[email] "${subject}" was not sent: ${[code ?? 'unknown error', responseCode].filter(Boolean).join(' ')}`);
  }
}
