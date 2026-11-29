import { type Habit, type HabitLog } from '@/habits/Habit';

import { type ReminderPlanInput, reminderPlan } from '../reminderPlan';

const habit = (overrides: Partial<Habit> & Pick<Habit, 'id' | 'title'>): Habit => ({
  minutes: null,
  remindAt: '07:00',
  shared: false,
  timesPerWeek: null,
  createdAt: new Date('2026-01-01T00:00:00Z'),
  ...overrides,
});

const READ = habit({ id: 'read', title: 'Read', remindAt: '07:30' });
const WALK = habit({ id: 'walk', title: 'Walk', remindAt: '18:00' });

// Wednesday 1 July 2026, 06:00 in Tokyo.
const NOW = new Date('2026-06-30T21:00:00Z');

const input = (overrides: Partial<ReminderPlanInput> = {}): ReminderPlanInput => ({
  now: NOW,
  timeZone: 'Asia/Tokyo',
  settings: { remindersOn: true, checkInAt: '20:00' },
  habits: [READ],
  logs: [],
  ...overrides,
});

const tokyo = (day: string, time: string) => new Date(`${day}T${time}:00+09:00`);
const times = (plan: ReturnType<typeof reminderPlan>, id: string) =>
  plan.filter((reminder) => reminder.id.startsWith(id)).map((reminder) => reminder.at);

test("each habit is reminded at its time, in the owner's time zone, for the next seven days", () => {
  const plan = reminderPlan(input());

  expect(times(plan, 'habit:read')).toEqual([
    tokyo('2026-07-01', '07:30'),
    tokyo('2026-07-02', '07:30'),
    tokyo('2026-07-03', '07:30'),
    tokyo('2026-07-04', '07:30'),
    tokyo('2026-07-05', '07:30'),
    tokyo('2026-07-06', '07:30'),
    tokyo('2026-07-07', '07:30'),
  ]);
});

test('a habit reminder says what to do, and that a little counts', () => {
  const [first] = reminderPlan(input());

  expect(first).toMatchObject({ title: 'Time for “Read”', body: 'Just 5 minutes counts.' });
});

test('a habit already done today is not reminded today', () => {
  const logs: HabitLog[] = [{ habitId: 'read', day: '2026-07-01' }];

  expect(times(reminderPlan(input({ logs })), 'habit:read')[0]).toEqual(
    tokyo('2026-07-02', '07:30'),
  );
});

test('times already past today are left out', () => {
  const plan = reminderPlan(input({ now: tokyo('2026-07-01', '12:00') }));

  expect(times(plan, 'habit:read')[0]).toEqual(tokyo('2026-07-02', '07:30'));
});

test('the evening check-in comes each day while habits are open, saying how many', () => {
  const plan = reminderPlan(input({ habits: [READ, WALK] }));

  expect(times(plan, 'check-in')).toHaveLength(7);
  expect(plan.find((reminder) => reminder.id === 'check-in:2026-07-01')).toMatchObject({
    at: tokyo('2026-07-01', '20:00'),
    title: 'Evening check-in',
    body: '2 habits still open today. Just 5 minutes counts.',
  });
});

test('the check-in counts only the habits still open', () => {
  const logs: HabitLog[] = [{ habitId: 'read', day: '2026-07-01' }];

  const plan = reminderPlan(input({ habits: [READ, WALK], logs }));

  expect(plan.find((reminder) => reminder.id === 'check-in:2026-07-01')?.body).toBe(
    '1 habit still open today. Just 5 minutes counts.',
  );
});

test('with every habit done today, there is no check-in today', () => {
  const logs: HabitLog[] = [{ habitId: 'read', day: '2026-07-01' }];

  const plan = reminderPlan(input({ logs }));

  expect(times(plan, 'check-in')[0]).toEqual(tokyo('2026-07-02', '20:00'));
});

test('with no habits there is nothing to remind', () => {
  expect(reminderPlan(input({ habits: [] }))).toEqual([]);
});

test('with reminders off there is nothing to remind', () => {
  const plan = reminderPlan(input({ settings: { remindersOn: false, checkInAt: '20:00' } }));

  expect(plan).toEqual([]);
});

test('a weekly habit is reminded only until it reaches its target that week', () => {
  const twiceWeekly = habit({ id: 'gym', title: 'Gym', timesPerWeek: 2 });
  // Monday and Tuesday done, so this week (to Sunday 5 July) needs nothing more.
  const logs: HabitLog[] = [
    { habitId: 'gym', day: '2026-06-29' },
    { habitId: 'gym', day: '2026-06-30' },
  ];

  const plan = reminderPlan(input({ habits: [twiceWeekly], logs }));

  expect(times(plan, 'habit:gym')[0]).toEqual(tokyo('2026-07-06', '07:00'));
  expect(times(plan, 'check-in')[0]).toEqual(tokyo('2026-07-06', '20:00'));
});

test('reminders come in time order, and stop at 60 (phones keep only so many)', () => {
  const many = Array.from({ length: 12 }, (_, i) =>
    habit({ id: `h${i}`, title: `Habit ${i}`, remindAt: `${String(8 + i).padStart(2, '0')}:00` }),
  );

  const plan = reminderPlan(input({ habits: many }));

  expect(plan).toHaveLength(60);
  const instants = plan.map((reminder) => reminder.at.getTime());
  expect(instants).toEqual([...instants].sort((a, b) => a - b));
});

test('each reminder has its own id', () => {
  const plan = reminderPlan(input({ habits: [READ, WALK] }));

  expect(new Set(plan.map((reminder) => reminder.id)).size).toBe(plan.length);
});
