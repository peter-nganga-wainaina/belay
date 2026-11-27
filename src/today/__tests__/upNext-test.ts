import { type Goal } from '@/goals/Goal';
import { type HabitForDay, type WeeklyHabitForDay } from '@/habits/todayHabits';
import { type Task } from '@/tasks/Task';

import { pickUpNext, upNextQueue } from '../upNext';

const TODAY = '2026-03-02';
const CREATED = new Date('2026-01-01T00:00:00Z');

const habit = (title: string, isDone = false): HabitForDay => ({
  id: `habit-${title}`,
  title,
  minutes: 20,
  remindAt: '07:30',
  shared: true,
  timesPerWeek: null,
  createdAt: CREATED,
  isDone,
});

const weekly = (title: string, isDone = false): WeeklyHabitForDay => ({
  ...habit(title, isDone),
  id: `weekly-${title}`,
  minutes: 60,
  remindAt: '18:00',
  timesPerWeek: 4,
  doneThisWeek: 2,
});

const task = (title: string, dueDate: string | null = TODAY, isDone = false): Task => ({
  id: `task-${title}`,
  title,
  dueDate,
  shared: true,
  createdAt: CREATED,
  doneAt: isDone ? CREATED : null,
});

const goal = (title: string, steps: [string, boolean][]): Goal => ({
  id: `goal-${title}`,
  title,
  shared: true,
  seed: 1,
  createdAt: CREATED,
  completedAt: null,
  steps: steps.map(([stepTitle, isDone]) => ({
    id: `step-${stepTitle}`,
    title: stepTitle,
    doneAt: isDone ? CREATED : null,
  })),
});

const titles = (queue: ReturnType<typeof upNextQueue>) => queue.map((item) => item.title);

test('open habits come first, then each goal’s current step, then open to-dos', () => {
  const queue = upNextQueue({
    habits: [habit('Stretch'), habit('Read')],
    weeklyHabits: [],
    goals: [goal('Plan a trip', [['Pick dates', false]])],
    tasks: [task('Call the bank')],
    today: TODAY,
  });

  expect(titles(queue)).toEqual(['Stretch', 'Read', 'Pick dates', 'Call the bank']);
});

test('open weekly habits come after the daily ones, before goal steps', () => {
  const queue = upNextQueue({
    habits: [habit('Read')],
    weeklyHabits: [weekly('Gym'), weekly('Swim', true)],
    goals: [goal('Plan a trip', [['Pick dates', false]])],
    tasks: [],
    today: TODAY,
  });

  expect(titles(queue)).toEqual(['Read', 'Gym', 'Pick dates']);
});

test('a weekly habit says how far along the week it is', () => {
  const [item] = upNextQueue({
    habits: [],
    weeklyHabits: [weekly('Gym')],
    goals: [],
    tasks: [],
    today: TODAY,
  });

  expect(item).toMatchObject({
    kind: 'weeklyHabit',
    id: 'weekly-Gym',
    meta: '2 of 4 this week · 18:00 · 1 hr',
  });
});

test('anything already done is left out', () => {
  const queue = upNextQueue({
    habits: [habit('Stretch', true)],
    weeklyHabits: [],
    goals: [goal('Run a 10k', [['Buy shoes', true]])],
    tasks: [task('Call the bank', TODAY, true)],
    today: TODAY,
  });

  expect(queue).toEqual([]);
});

test('each item says what kind it is and gives its details', () => {
  const queue = upNextQueue({
    habits: [habit('Read')],
    weeklyHabits: [],
    goals: [
      goal('Plan a trip', [
        ['Pick dates', true],
        ['Book flights', false],
        ['Pack', false],
      ]),
    ],
    tasks: [task('Call the bank'), task('Sort the garage', null)],
    today: TODAY,
  });

  expect(queue.map(({ kind, meta }) => ({ kind, meta }))).toEqual([
    { kind: 'habit', meta: 'Every day · 07:30 · 20 min' },
    { kind: 'step', meta: 'Step 2 of 3 · Plan a trip' },
    { kind: 'task', meta: 'Due today' },
    { kind: 'task', meta: 'No due date' },
  ]);
});

test('a goal step is identified by the step, so it can be completed', () => {
  const [item] = upNextQueue({
    habits: [],
    weeklyHabits: [],
    goals: [goal('Plan a trip', [['Pick dates', false]])],
    tasks: [],
    today: TODAY,
  });

  expect(item).toMatchObject({ kind: 'step', id: 'step-Pick dates' });
});

describe('choosing the one thing to show', () => {
  const queue = upNextQueue({
    habits: [habit('Read')],
    weeklyHabits: [],
    goals: [],
    tasks: [task('Call the bank'), task('Sort the garage')],
    today: TODAY,
  });

  test('without skipping, it is the first item, with the rest counted', () => {
    expect(pickUpNext(queue, 0)).toMatchObject({ item: { title: 'Read' }, laterCount: 2 });
  });

  test('"Not now" moves on to the next item', () => {
    expect(pickUpNext(queue, 1)?.item.title).toBe('Call the bank');
  });

  test('skipping past the end comes back round to the start', () => {
    expect(pickUpNext(queue, 3)?.item.title).toBe('Read');
  });

  test('with nothing left there is nothing to show', () => {
    expect(pickUpNext([], 2)).toBeNull();
  });
});
