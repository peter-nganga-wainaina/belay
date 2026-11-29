import { isInQuietHours, quietHoursLabel } from '../quietHours';

describe('isInQuietHours', () => {
  const overnight = { start: '22:00', end: '07:00' };

  test.each(['22:00', '23:59', '00:00', '03:15', '06:55'])(
    '%s is inside quiet hours that run past midnight',
    (time) => expect(isInQuietHours(time, overnight)).toBe(true),
  );

  test.each(['07:00', '12:00', '21:55'])('%s is outside them', (time) =>
    expect(isInQuietHours(time, overnight)).toBe(false),
  );

  test('quiet hours within one day hold only the times between their ends', () => {
    const afternoon = { start: '13:00', end: '15:00' };

    expect(isInQuietHours('14:00', afternoon)).toBe(true);
    expect(isInQuietHours('15:00', afternoon)).toBe(false);
    expect(isInQuietHours('12:55', afternoon)).toBe(false);
  });
});

test('quietHoursLabel reads as a range', () => {
  expect(quietHoursLabel({ start: '22:00', end: '07:00' })).toBe('22:00–07:00');
});
