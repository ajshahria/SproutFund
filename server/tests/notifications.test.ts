import { expect, test } from 'vitest';
import { Notification } from '../src/models/Notification';
import { addUser, call, inDays, useDatabase } from './helpers';

useDatabase();

const add = (message: string, extra: object = {}) =>
  Notification.create({ message, toEmail: 'supporter@example.com', actionRoute: '/dashboard/my-contributions', ...extra });

test('shows only my notifications, newest first', async () => {
  const supporter = await addUser('supporter');
  await add('old', { time: inDays(-2) });
  await add('new', { time: inDays(-1) });
  await add('other', { toEmail: 'other@example.com' });
  const res = await call('get', '/notifications', supporter);
  expect(res.status).toBe(200);
  expect(res.body.data.map((n: { message: string }) => n.message)).toEqual(['new', 'old']);
});

test('shows the latest 50', async () => {
  const supporter = await addUser('supporter');
  await Promise.all(Array.from({ length: 51 }, (_, i) => add(`n${i}`, { time: inDays(-i) })));
  const { data } = (await call('get', '/notifications', supporter)).body;
  expect([data.length, data[0].message, data[49].message]).toEqual([50, 'n0', 'n49']);
});

test('marks only my notifications as read', async () => {
  const supporter = await addUser('supporter');
  await add('one');
  await add('two');
  await add('seen', { is_read: true });
  await add('other', { toEmail: 'other@example.com' });
  const res = await call('patch', '/notifications/read', supporter);
  expect(res.status).toBe(200);
  expect(res.body).toEqual({ data: { updated: 2 } });
  expect((await Notification.find({ is_read: false })).map((n) => n.message)).toEqual(['other']);
});
