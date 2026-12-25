interface EmailInput {
  to: string;
  subject: string;
  html: string;
}

/** Never throws. Only logs until T17 adds Nodemailer. */
export async function sendEmail({ to, subject }: EmailInput): Promise<void> {
  console.log(`[email] to ${to}: ${subject}`);
}
