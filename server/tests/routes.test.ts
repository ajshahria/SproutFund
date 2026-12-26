import { expect, test } from 'vitest';
import campaignRoutes from '../src/routes/campaigns.routes';

test('named campaign routes come before /:id', () => {
  const gets = campaignRoutes.stack
    .filter((layer) => layer.route?.stack.some((handler) => handler.method === 'get'))
    .map((layer) => layer.route!.path);
  expect(gets.at(-1)).toBe('/:id');
  expect(gets).toEqual(expect.arrayContaining(['/top', '/mine', '/all']));
});
