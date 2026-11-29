import {
  addDays,
  instantAt,
  localDate,
  localTime,
  longDate,
  startOfLocalDay,
  weekStart,
} from '../localDate';

describe('localDate', () => {
  const instant = new Date('2026-03-10T22:30:00Z');

  test('is the calendar day in the given time zone', () => {
    expect(localDate(instant, 'UTC')).toBe('2026-03-10');
    expect(localDate(instant, 'Pacific/Auckland')).toBe('2026-03-11');
    expect(localDate(instant, 'America/Chicago')).toBe('2026-03-10');
  });

  test('two users more than 11 hours apart can be on different days at the same moment', () => {
    const moment = new Date('2026-06-01T11:30:00Z');

    expect(localDate(moment, 'Pacific/Kiritimati')).toBe('2026-06-02');
    expect(localDate(moment, 'Pacific/Pago_Pago')).toBe('2026-06-01');
  });
});

describe('addDays', () => {
  test('moves across month and year ends', () => {
    expect(addDays('2026-01-31', 1)).toBe('2026-02-01');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });

  test('is unaffected by daylight saving changes', () => {
    expect(addDays('2026-03-07', 2)).toBe('2026-03-09');
  });
});

describe('startOfLocalDay', () => {
  test('is midnight of that day in the given time zone', () => {
    const now = new Date('2026-03-10T22:30:00Z');

    expect(startOfLocalDay(now, 'UTC').toISOString()).toBe('2026-03-10T00:00:00.000Z');
    // Auckland is UTC+13 in March, so its 11 March starts at 11:00 UTC on the 10th.
    expect(startOfLocalDay(now, 'Pacific/Auckland').toISOString()).toBe('2026-03-10T11:00:00.000Z');
  });

  test('handles a day that starts just after a daylight saving change', () => {
    // New York springs forward at 02:00 on 8 March 2026; midnight is still UTC-5.
    const now = new Date('2026-03-08T15:00:00Z');

    expect(startOfLocalDay(now, 'America/New_York').toISOString()).toBe('2026-03-08T05:00:00.000Z');
  });
});

describe('longDate', () => {
  test("names the day in the owner's time zone", () => {
    const now = new Date('2026-03-10T22:30:00Z');

    expect(longDate(now, 'UTC')).toBe('Tuesday, March 10');
    expect(longDate(now, 'Pacific/Auckland')).toBe('Wednesday, March 11');
  });
});

describe('weekStart', () => {
  test.each([
    ['a Monday', '2026-03-09', '2026-03-09'],
    ['a Tuesday', '2026-03-10', '2026-03-09'],
    ['a Sunday, the last day of its week', '2026-03-15', '2026-03-09'],
    ['a day in a week that starts in the month before', '2026-04-01', '2026-03-30'],
  ])('for %s is that week’s Monday', (_name, day, monday) => {
    expect(weekStart(day)).toBe(monday);
  });
});

describe('instantAt', () => {
  test('is that wall-clock time on that day in the given time zone', () => {
    expect(instantAt('2026-07-01', '07:30', 'Asia/Tokyo')).toEqual(
      new Date('2026-06-30T22:30:00Z'),
    );
    expect(instantAt('2026-07-01', '20:00', 'America/New_York')).toEqual(
      new Date('2026-07-02T00:00:00Z'),
    );
  });

  test('follows daylight saving: the same time keeps its local hour across the change', () => {
    expect(instantAt('2026-03-28', '09:00', 'Europe/London')).toEqual(
      new Date('2026-03-28T09:00:00Z'),
    );
    expect(instantAt('2026-03-29', '09:00', 'Europe/London')).toEqual(
      new Date('2026-03-29T08:00:00Z'),
    );
  });

  test('a time skipped by the clocks going forward lands just after the gap', () => {
    // 01:30 doesn't exist in London that day: clocks jump from 01:00 to 02:00.
    expect(instantAt('2026-03-29', '01:30', 'Europe/London')).toEqual(
      new Date('2026-03-29T01:30:00Z'),
    );
  });
});

describe('localTime', () => {
  test("is the wall-clock 'HH:MM' in the given time zone", () => {
    const instant = new Date('2026-07-01T23:05:00Z');

    expect(localTime(instant, 'Asia/Tokyo')).toBe('08:05');
    expect(localTime(instant, 'UTC')).toBe('23:05');
  });
});
