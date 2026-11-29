import { type Habit } from '@/habits/Habit';

import { appIconState } from '../appIconState';

const TODAY = '2026-07-01';

const habit = (id: string, timesPerWeek: number | null = null): Habit => ({
  id,
  title: id,
  minutes: null,
  remindAt: '07:00',
  shared: true,
  timesPerWeek,
  createdAt: new Date('2026-01-01T00:00:00Z'),
});

test('is faded with a dot while a daily habit is still open today', () => {
  const habits = [habit('read'), habit('stretch')];
  const logs = [{ habitId: 'read', day: TODAY }];

  expect(appIconState(habits, logs, TODAY)).toBe('open');
});

test('is bright once every daily habit is done today', () => {
  const habits = [habit('read'), habit('stretch')];
  const logs = [
    { habitId: 'read', day: TODAY },
    { habitId: 'stretch', day: TODAY },
  ];

  expect(appIconState(habits, logs, TODAY)).toBe('done');
});

test('is bright with no daily habits at all', () => {
  expect(appIconState([], [], TODAY)).toBe('done');
});

test('a habit done on another day still leaves today open', () => {
  const logs = [{ habitId: 'read', day: '2026-06-30' }];

  expect(appIconState([habit('read')], logs, TODAY)).toBe('open');
});

test('a weekly habit not done today does not fade it', () => {
  const habits = [habit('read'), habit('swim', 3)];
  const logs = [{ habitId: 'read', day: TODAY }];

  expect(appIconState(habits, logs, TODAY)).toBe('done');
});
