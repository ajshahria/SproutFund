import { expect, test } from 'vitest';
import { Report } from '../src/models/Report';
import { addCampaign, addUser, call, inDays, useDatabase } from './helpers';

useDatabase();

const addReport = (campaign: { id: string }, extra: object = {}) =>
  Report.create({
    campaign_id: campaign.id, campaign_title: 'Solar Lamps', creator_email: 'creator@example.com',
    reporter_name: 'supporter', reporter_email: 'supporter@example.com', reason: 'The photos are copied.', ...extra,
  });

test('a report saves the campaign and reporter from the database', async () => {
  const supporter = await addUser('supporter');
  const campaign = await addCampaign();
  const res = await call('post', '/reports', supporter, {
    campaign_id: campaign.id, reason: '  The photos are copied.  ',
    status: 'resolved', reporter_email: 'fake@example.com', creator_email: 'fake@example.com', campaign_title: 'Fake',
  });
  expect(res.status).toBe(201);
  expect(res.body.data).toMatchObject({
    campaign_id: campaign.id, campaign_title: 'Solar Lamps', creator_email: 'creator@example.com',
    reporter_name: 'supporter', reporter_email: 'supporter@example.com', reason: 'The photos are copied.', status: 'open',
  });
});

test('one report per person per campaign, even at the same moment', async () => {
  const supporter = await addUser('supporter');
  const creator = await addUser('creator');
  const campaign = await addCampaign();
  const report = (user: { id: string }, id = campaign.id) => call('post', '/reports', user, { campaign_id: id, reason: 'Spam' });
  const results = await Promise.all([report(supporter), report(supporter)]);
  expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
  expect(results.find((r) => r.status === 409)!.body.code).toBe('ALREADY_REPORTED');
  expect((await report(creator)).status).toBe(201);
  expect((await report(supporter, (await addCampaign()).id)).status).toBe(201);
  expect(await Report.countDocuments()).toBe(3);
});

test('only campaigns the public can see can be reported', async () => {
  const supporter = await addUser('supporter');
  const status = async (id: string) => (await call('post', '/reports', supporter, { campaign_id: id, reason: 'Spam' })).status;
  expect(await status((await addCampaign({ deadline: inDays(-1) })).id)).toBe(201);
  expect(await status((await addCampaign({ status: 'pending' })).id)).toBe(404);
  expect(await status('64b000000000000000000001')).toBe(404);
});

test.each([
  ['a blank reason', { reason: '   ' }],
  ['a reason over 500 characters', { reason: 'a'.repeat(501) }],
  ['a bad campaign id', { campaign_id: 'nope' }],
])('rejects %s with 400', async (_name, extra) => {
  const supporter = await addUser('supporter');
  const campaign = await addCampaign();
  expect((await call('post', '/reports', supporter, { campaign_id: campaign.id, reason: 'Spam', ...extra })).status).toBe(400);
});

test('an admin sees every report, newest first', async () => {
  const admin = await addUser('admin');
  await addReport(await addCampaign(), { reason: 'old', date: inDays(-2) });
  await addReport(await addCampaign(), { reason: 'new', date: inDays(-1), status: 'dismissed' });
  const res = await call('get', '/reports', admin);
  expect(res.body.data.map((r: { reason: string }) => r.reason)).toEqual(['new', 'old']);
});

test.each(['resolved', 'dismissed'])('an open report can be %s once', async (status) => {
  const admin = await addUser('admin');
  const report = await addReport(await addCampaign());
  const res = await call('patch', `/reports/${report.id}`, admin, { status });
  expect([res.status, res.body.data.status]).toEqual([200, status]);
  const again = await call('patch', `/reports/${report.id}`, admin, { status: 'dismissed' });
  expect([again.status, again.body.code]).toEqual([409, 'REPORT_CLOSED']);
  expect((await Report.findById(report.id).orFail()).status).toBe(status);
});

test('a missing report is 404 and an unknown status is 400', async () => {
  const admin = await addUser('admin');
  const path = '/reports/64b000000000000000000001';
  expect((await call('patch', path, admin, { status: 'resolved' })).status).toBe(404);
  expect((await call('patch', path, admin, { status: 'open' })).status).toBe(400);
});
