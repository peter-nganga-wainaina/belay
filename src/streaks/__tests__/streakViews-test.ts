import { type StreakDay } from '../Streak';
import { flameStrip, restDaysNote, safeStreakNote } from '../streakViews';

describe('flameStrip', () => {
  const days = [
    { day: '2026-11-19', state: 'none' },
    { day: '2026-11-20', state: 'done' },
    { day: '2026-11-21', state: 'rest' },
    { day: '2026-11-22', state: 'missed' },
    { day: '2026-11-23', state: 'done' },
    { day: '2026-11-24', state: 'done' },
    { day: '2026-11-25', state: 'open' },
  ] as const;

  test('names each day by its weekday and calls the last one Today', () => {
    expect(flameStrip([...days]).map((day) => day.label)).toEqual([
      'Thu',
      'Fri',
      'Sat',
      'Sun',
      'Mon',
      'Tue',
      'Today',
    ]);
  });

  test('lights done days and freezes covered days in ice', () => {
    expect(flameStrip([...days]).map((day) => day.flame)).toEqual([
      'off',
      'lit',
      'frozen',
      'off',
      'lit',
      'lit',
      'off',
    ]);
  });

  test('describes each day for screen readers', () => {
    const strip = flameStrip([...days]);
    expect(strip[1].description).toBe('Fri: all habits done');
    expect(strip[2].description).toBe('Sat: covered by a rest day');
    expect(strip[6].description).toBe('Today: not done yet');
  });

  test('says when a freeze covered a day', () => {
    const frozen = days.map((day) =>
      day.state === 'rest' ? { ...day, coveredBy: 'freeze' as const } : day,
    );
    expect(flameStrip(frozen)[2]!.description).toBe('Sat: covered by a freeze');
  });
});

describe('safeStreakNote', () => {
  // Wednesday 2026-11-25 is today.
  const week = (states: StreakDay['state'][], coveredBy?: StreakDay['coveredBy']): StreakDay[] =>
    states.map((state, index) => ({
      day: `2026-11-${19 + index}`,
      state,
      ...(state === 'rest' && coveredBy ? { coveredBy } : {}),
    }));
  const summary = (days: StreakDay[], streak = 12) => ({ streak, restDaysLeft: 0, days });

  test('names yesterday when it was covered', () => {
    const days = week(['done', 'done', 'done', 'done', 'done', 'rest', 'open'], 'restDay');

    expect(safeStreakNote(summary(days), null)).toEqual({
      day: '2026-11-24',
      message: "Yesterday was covered by a rest day, so you're still on 12 days.",
    });
  });

  test('names an earlier day by its weekday, and says a freeze covered it', () => {
    const days = week(['done', 'done', 'rest', 'done', 'done', 'done', 'open'], 'freeze');

    expect(safeStreakNote(summary(days, 1), null)?.message).toBe(
      "Saturday was covered by a freeze, so you're still on 1 day.",
    );
  });

  test('takes a rest day from an older server to be a rest day', () => {
    const days = week(['done', 'done', 'done', 'done', 'done', 'rest', 'open']);

    expect(safeStreakNote(summary(days), null)?.message).toMatch(/covered by a rest day/);
  });

  test('is about the latest covered day the user has not seen', () => {
    const days = week(['rest', 'done', 'done', 'rest', 'done', 'done', 'open'], 'restDay');

    expect(safeStreakNote(summary(days), null)?.day).toBe('2026-11-22');
    expect(safeStreakNote(summary(days), '2026-11-19')?.day).toBe('2026-11-22');
    expect(safeStreakNote(summary(days), '2026-11-22')).toBeNull();
  });

  test('is not shown without a covered day or a streak', () => {
    expect(
      safeStreakNote(summary(week(['done', 'done', 'done', 'done', 'done', 'done', 'open'])), null),
    ).toBeNull();
    const days = week(['done', 'done', 'done', 'done', 'missed', 'rest', 'open'], 'restDay');
    expect(safeStreakNote(summary(days, 0), null)).toBeNull();
  });
});

describe('restDaysNote', () => {
  test('counts rest days with the right plural', () => {
    expect(restDaysNote(1)).toMatch(/1 rest day left this week/);
    expect(restDaysNote(2)).toMatch(/2 rest days left this week/);
    expect(restDaysNote(0)).toMatch(/no rest days left this week/);
  });
});
