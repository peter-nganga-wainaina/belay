import { type Habit, type HabitLog } from '../Habit';
import { habitMeta, habitsForDay, timeLabel } from '../todayHabits';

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
