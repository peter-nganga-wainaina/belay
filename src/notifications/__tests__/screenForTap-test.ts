import { screenForTap } from '../screenForTap';

test.each([
  [{ url: '/together' }, '/together'],
  [{ url: '/' }, '/'],
])('a tap on a notification for %j opens %s', (data, screen) => {
  expect(screenForTap(data)).toBe(screen);
});

test.each([
  ['an unknown screen', { url: '/settings/../../elsewhere' }],
  ['a web address', { url: 'https://example.com' }],
  ['no address', {}],
  ['nothing at all', undefined],
])('%s opens nothing', (_, data) => {
  expect(screenForTap(data)).toBeNull();
});
