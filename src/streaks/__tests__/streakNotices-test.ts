import { parseAcknowledged } from '../streakNotices';

test('reads a saved day, and nothing else', () => {
  expect(parseAcknowledged('2026-12-12')).toBe('2026-12-12');
  expect(parseAcknowledged(null)).toBeNull();
  expect(parseAcknowledged('')).toBeNull();
  expect(parseAcknowledged('{"day":"2026-12-12"}')).toBeNull();
});
