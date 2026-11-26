import { flameStrip, restDaysNote } from '../streakViews';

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

  test('lights done days fully and rest days softly', () => {
    expect(flameStrip([...days]).map((day) => day.flame)).toEqual([
      'off',
      'lit',
      'soft',
      'off',
      'lit',
      'lit',
      'off',
    ]);
  });

  test('describes each day for screen readers', () => {
    const strip = flameStrip([...days]);
    expect(strip[1].description).toBe('Fri: all habits done');
    expect(strip[2].description).toBe('Sat: rest day');
    expect(strip[6].description).toBe('Today: not done yet');
  });
});

describe('restDaysNote', () => {
  test('counts rest days with the right plural', () => {
    expect(restDaysNote(1)).toMatch(/1 rest day left this week/);
    expect(restDaysNote(2)).toMatch(/2 rest days left this week/);
    expect(restDaysNote(0)).toMatch(/no rest days left this week/);
  });
});
