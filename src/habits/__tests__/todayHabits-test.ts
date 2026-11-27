import { type Habit, type HabitLog } from '../Habit';
import { habitMeta, habitsForDay, timeLabel, weeklyHabitsForDay, weeklyMeta } from '../todayHabits';

let nextId = 1;
function habit(overrides: Partial<Habit>): Habit {
  return {
    id: `h${nextId++}`,
    title: 'A habit',
    minutes: null,
    remindAt: '19:00',
    shared: true,
    timesPerWeek: null,
    createdAt: new Date('2026-03-01T00:00:00Z'),
    ...overrides,
  };
}

describe('habitsForDay', () => {
  test('orders habits by reminder time, then by when they were added', () => {
    const evening = habit({ title: 'evening', remindAt: '21:00' });
    const morningOld = habit({
      title: 'morning, older',
      remindAt: '07:00',
      createdAt: new Date('2026-03-01'),
    });
    const morningNew = habit({
      title: 'morning, newer',
      remindAt: '07:00',
      createdAt: new Date('2026-03-02'),
    });

    const { habits } = habitsForDay([evening, morningNew, morningOld], [], '2026-03-10');

    expect(habits.map((h) => h.title)).toEqual(['morning, older', 'morning, newer', 'evening']);
  });

  test('marks a habit done only when it has a log for that day', () => {
    const read = habit({ title: 'Read' });
    const walk = habit({ title: 'Walk' });
    const logs: HabitLog[] = [
      { habitId: read.id, day: '2026-03-10' },
      { habitId: walk.id, day: '2026-03-09' },
    ];

    const { habits, doneCount } = habitsForDay([read, walk], logs, '2026-03-10');

    expect(habits.map((h) => [h.title, h.isDone])).toEqual([
      ['Read', true],
      ['Walk', false],
    ]);
    expect(doneCount).toBe(1);
  });

  test('leaves weekly habits off the Every day list', () => {
    const read = habit({ title: 'Read' });
    const gym = habit({ title: 'Gym', timesPerWeek: 4 });

    const { habits } = habitsForDay([read, gym], [], '2026-03-10');

    expect(habits.map((h) => h.title)).toEqual(['Read']);
  });
});

describe('weeklyHabitsForDay', () => {
  // 2026-03-09 is a Monday, so the week of 2026-03-11 runs from the 9th to the 15th.
  const TODAY = '2026-03-11';
  const log = (habitId: string, day: string): HabitLog => ({ habitId, day });

  test('counts the days done since Monday, not last week', () => {
    const gym = habit({ title: 'Gym', timesPerWeek: 4 });
    const logs = [log(gym.id, '2026-03-08'), log(gym.id, '2026-03-09'), log(gym.id, '2026-03-10')];

    const [shown] = weeklyHabitsForDay([gym], logs, TODAY);

    expect(shown).toMatchObject({ title: 'Gym', doneThisWeek: 2, isDone: false });
  });

  test('leaves out daily habits', () => {
    const read = habit({ title: 'Read' });

    expect(weeklyHabitsForDay([read], [], TODAY)).toEqual([]);
  });

  test('a habit whose target was met on an earlier day is off the list', () => {
    const swim = habit({ title: 'Swim', timesPerWeek: 2 });
    const logs = [log(swim.id, '2026-03-09'), log(swim.id, '2026-03-10')];

    expect(weeklyHabitsForDay([swim], logs, TODAY)).toEqual([]);
  });

  test('a habit whose target was met today stays, done, so it can be unticked', () => {
    const swim = habit({ title: 'Swim', timesPerWeek: 2 });
    const logs = [log(swim.id, '2026-03-09'), log(swim.id, TODAY)];

    const [shown] = weeklyHabitsForDay([swim], logs, TODAY);

    expect(shown).toMatchObject({ title: 'Swim', doneThisWeek: 2, isDone: true });
  });

  test('orders habits by reminder time', () => {
    const late = habit({ title: 'late', remindAt: '20:00', timesPerWeek: 3 });
    const early = habit({ title: 'early', remindAt: '06:00', timesPerWeek: 3 });

    expect(weeklyHabitsForDay([late, early], [], TODAY).map((h) => h.title)).toEqual([
      'early',
      'late',
    ]);
  });
});

describe('weeklyMeta', () => {
  test('adds how many times it was done this week to the time and length', () => {
    const gym = { remindAt: '18:00', minutes: 60, timesPerWeek: 4, doneThisWeek: 2 };

    expect(weeklyMeta(gym)).toBe('18:00 · 1 hr · 2 of 4 this week');
  });

  test('leaves the length out when there is none', () => {
    const gym = { remindAt: '18:00', minutes: null, timesPerWeek: 4, doneThisWeek: 0 };

    expect(weeklyMeta(gym)).toBe('18:00 · 0 of 4 this week');
  });
});

describe('timeLabel', () => {
  test.each([
    ['07:30', '07:30'],
    ['00:05', '00:05'],
    ['12:00', '12:00'],
    ['19:00', '19:00'],
  ])('%s reads "%s"', (time, label) => {
    expect(timeLabel(time)).toBe(label);
  });
});

describe('habitMeta', () => {
  test('shows the reminder time and duration', () => {
    expect(habitMeta(habit({ remindAt: '07:30', minutes: 20 }))).toBe('07:30 · 20 min');
  });

  test('shows long durations in hours', () => {
    expect(habitMeta(habit({ remindAt: '07:30', minutes: 90 }))).toBe('07:30 · 1 hr 30');
  });

  test('leaves out the duration when there is none', () => {
    expect(habitMeta(habit({ remindAt: '07:30', minutes: null }))).toBe('07:30');
  });
});
