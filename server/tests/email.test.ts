import nodemailer from 'nodemailer';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { Contribution } from '../src/models/Contribution';
import { User } from '../src/models/User';
import { Withdrawal } from '../src/models/Withdrawal';
import { sendEmail } from '../src/services/email.service';
import { addCampaign, addUser, call, useDatabase } from './helpers';

useDatabase();

const createTransport = vi.mocked(nodemailer.createTransport);
const settings = createTransport.mock.calls[0]?.[0]; // read before the mocks are cleared
const sendMail = vi.mocked(nodemailer.createTransport().sendMail);
beforeEach(() => { sendMail.mockReset().mockResolvedValue({} as never); });
afterEach(() => vi.restoreAllMocks());

const sent = () => sendMail.mock.calls.map(([mail]) => mail as { from: unknown; to: string; subject: string; html: string });

async function setUp() {
  const admin = await addUser('admin');
  const creator = await addUser('creator', 'creator', { raised_credits: 200, reserved_credits: 200 });
  await addUser('supporter');
  return { admin, creator };
}

const addContribution = async () => {
  const campaign = await addCampaign({ campaign_title: 'Lamps <img src=x>' });
  return Contribution.create({
    campaign_id: campaign.id, campaign_title: campaign.campaign_title, contribution_amount: 40,
    supporter_email: 'supporter@example.com', supporter_name: 'supporter', creator_name: 'creator', creator_email: 'creator@example.com',
  });
};

const addWithdrawal = () =>
  Withdrawal.create({
    creator_email: 'creator@example.com', creator_name: 'creator', withdrawal_credit: 200, withdrawal_amount: 10,
    payment_system: 'Bkash', account_number: '01700000000',
  });

test('connects to Gmail with the account from the environment, and gives up quickly', () => {
  expect(settings).toMatchObject({
    service: 'gmail', auth: { user: 'test@example.com', pass: 'unused' },
    connectionTimeout: 5000, greetingTimeout: 5000, socketTimeout: 10_000,
  });
});

test('puts the message in the SproutFund layout', async () => {
  await sendEmail({ to: 'rina@example.com', subject: 'Approved', html: '<p>Hello Rina</p>' });
  expect(sent()).toHaveLength(1);
  const [mail] = sent();
  expect(mail).toMatchObject({ from: { name: 'SproutFund', address: 'test@example.com' }, to: 'rina@example.com', subject: 'Approved' });
  expect(mail.html).toContain('<p>Hello Rina</p>');
  expect(mail.html).toContain('#0F766E');
  expect(mail.html).toContain('href="http://localhost:3000/dashboard"');
});

test('a failure is logged without the password or recipient, and not thrown', async () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => {});
  sendMail.mockRejectedValueOnce(
    Object.assign(new Error('Rejected <rina@example.com>'), { code: 'EENVELOPE', responseCode: 550 }),
  );
  await expect(sendEmail({ to: 'rina@example.com', subject: 'Approved', html: '<p>Hi</p>' })).resolves.toBeUndefined();
  expect(log).toHaveBeenCalledTimes(1);
  const line = log.mock.calls[0].join(' ');
  expect(line).toContain('Approved');
  expect(line).toContain('EENVELOPE 550');
  expect(line).not.toMatch(/unused|rina@example\.com/);
});

test.each(['approve', 'reject'])('contribution %s emails the supporter', async (action) => {
  const { creator } = await setUp();
  const contribution = await addContribution();
  expect((await call('patch', `/contributions/${contribution.id}/${action}`, creator)).status).toBe(200);
  expect(sent().map((m) => m.to)).toEqual(['supporter@example.com']);
  expect(sent()[0].html).not.toContain('<img');
});

test.each([['pending', 'approved'], ['pending', 'rejected'], ['approved', 'suspended']])(
  'a %s campaign that is %s emails the creator', async (from, to) => {
    const { admin } = await setUp();
    const campaign = await addCampaign({ status: from, campaign_title: 'Lamps <img src=x>' });
    expect((await call('patch', `/campaigns/${campaign.id}/status`, admin, { status: to })).status).toBe(200);
    expect(sent().map((m) => m.to)).toEqual(['creator@example.com']);
    expect(sent()[0].html).toContain(to);
    expect(sent()[0].html).not.toContain('<img');
  },
);

test('a campaign deleted by an admin emails the creator', async () => {
  const { admin } = await setUp();
  const campaign = await addCampaign();
  expect((await call('delete', `/campaigns/${campaign.id}`, admin)).status).toBe(200);
  expect(sent().map((m) => m.to)).toEqual(['creator@example.com']);
});

test('an approved withdrawal emails the creator', async () => {
  const { admin } = await setUp();
  expect((await call('patch', `/withdrawals/${(await addWithdrawal()).id}/approve`, admin)).status).toBe(200);
  expect(sent().map((m) => m.to)).toEqual(['creator@example.com']);
});

test('actions still work when every email fails', async () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => {});
  sendMail.mockRejectedValue(new Error('Invalid login'));
  const { admin, creator } = await setUp();
  const contribution = await addContribution();
  expect((await call('patch', `/contributions/${contribution.id}/reject`, creator)).status).toBe(200);
  expect((await call('patch', `/withdrawals/${(await addWithdrawal()).id}/approve`, admin)).status).toBe(200);
  expect((await call('patch', `/campaigns/${contribution.campaign_id}/status`, admin, { status: 'suspended' })).status).toBe(200);
  expect(log).toHaveBeenCalledTimes(3);
  expect((await User.findOne({ role: 'supporter' }).orFail()).credits).toBe(40);
  expect(await User.findOne({ role: 'creator' })).toMatchObject({ raised_credits: 0, reserved_credits: 0 });
});
