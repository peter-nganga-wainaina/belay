import { createSignedInFake } from '@/auth/testing/signedInFake';
import { type Goal } from '@/goals/Goal';
import { type Habit, type HabitLog } from '@/habits/Habit';
import { fakeServices } from '@/services/testing/fakeServices';
import { type Task } from '@/tasks/Task';

import { loadWidgetContent, type WidgetDay, widgetContent } from '../widgetContent';
import { FakeWidgetPreferences } from '../FakeWidgetPreferences';
import { DEFAULT_WIDGET_PREFERENCES } from '../widgetPreferences';

// Wednesday 10 June 2026, 09:00 in UTC.
const NOW = new Date('2026-06-10T09:00:00Z');
const TODAY = '2026-06-10';

const habit = (id: string, changes: Partial<Habit> = {}): Habit => ({
  id,
  title: `Habit ${id}`,
  minutes: null,
  remindAt: '08:00',
  shared: false,
  timesPerWeek: null,
  createdAt: new Date('2026-01-01T00:00:00Z'),
  ...changes,
});

const task = (id: string, changes: Partial<Task> = {}): Task => ({
  id,
  title: `Task ${id}`,
  dueDate: null,
  shared: false,
  doneAt: null,
  createdAt: new Date('2026-06-01T00:00:00Z'),
  ...changes,
});

const goal = (id: string, steps: Goal['steps']): Goal => ({
  id,
  title: `Goal ${id}`,
  shared: false,
  seed: 1,
  createdAt: new Date('2026-01-01T00:00:00Z'),
  completedAt: null,
  steps,
});

const day = (changes: Partial<WidgetDay> = {}): WidgetDay => ({
  preferences: DEFAULT_WIDGET_PREFERENCES,
  timeZone: 'UTC',
  tasks: [],
  habits: [],
  logs: [],
  goals: [],
  streak: 4,
  ...changes,
});

const titles = (content: ReturnType<typeof widgetContent>) =>
  content.status === 'ready' ? content.items.map((item) => item.title) : [];

test('lists habits not yet done today, by reminder time, then open to-dos', () => {
  const content = widgetContent(
    day({
      habits: [
        habit('late', { title: 'Stretch', remindAt: '21:30' }),
        habit('early', { title: 'Read', remindAt: '07:00' }),
        habit('done', { title: 'Walk' }),
      ],
      logs: [{ habitId: 'done', day: TODAY }],
      tasks: [task('t', { title: 'Pay rent', dueDate: TODAY })],
    }),
    NOW,
  );

  expect(titles(content)).toEqual(['Read', 'Stretch', 'Pay rent']);
  expect(content).toMatchObject({ status: 'ready', doneCount: 1, streak: 4 });
});

test('each item says what it is', () => {
  const content = widgetContent(
    day({
      habits: [
        habit('daily', { remindAt: '18:00' }),
        habit('weekly', { timesPerWeek: 3, remindAt: '07:00' }),
      ],
      logs: [{ habitId: 'weekly', day: '2026-06-08' }],
      tasks: [
        task('today', { dueDate: TODAY }),
        task('late', { dueDate: '2026-06-01' }),
        task('later', { dueDate: '2026-06-12' }),
        task('whenever'),
      ],
    }),
    NOW,
  );

  expect(content.status === 'ready' && content.items).toEqual([
    { key: 'habit-daily', title: 'Habit daily', note: 'Habit · 18:00', isUrgent: false },
    { key: 'habit-weekly', title: 'Habit weekly', note: '1 of 3 this week', isUrgent: false },
    { key: 'task-late', title: 'Task late', note: 'Was due Jun 1', isUrgent: true },
    { key: 'task-today', title: 'Task today', note: 'Due today', isUrgent: true },
    { key: 'task-later', title: 'Task later', note: 'Due Fri', isUrgent: false },
    { key: 'task-whenever', title: 'Task whenever', note: null, isUrgent: false },
  ]);
});

test('to-dos and weekly habits finished today count as done and leave the list', () => {
  const logs: HabitLog[] = [{ habitId: 'weekly', day: TODAY }];
  const content = widgetContent(
    day({
      habits: [habit('weekly', { timesPerWeek: 2 })],
      logs,
      tasks: [
        task('done', { doneAt: new Date('2026-06-10T08:00:00Z') }),
        task('open'),
        // Checked off yesterday: not today's.
        task('old', { doneAt: new Date('2026-06-09T20:00:00Z') }),
      ],
    }),
    NOW,
  );

  expect(titles(content)).toEqual(['Task open']);
  expect(content).toMatchObject({ doneCount: 2 });
});

test('only the lists that are switched on are shown', () => {
  const everything = {
    habits: [habit('h')],
    tasks: [task('t')],
    goals: [goal('g', [{ id: 's1', title: 'First camp', doneAt: null }])],
  };

  expect(
    titles(
      widgetContent(
        day({ ...everything, preferences: { tasks: true, habits: false, goalSteps: false } }),
        NOW,
      ),
    ),
  ).toEqual(['Task t']);
  expect(
    titles(
      widgetContent(
        day({ ...everything, preferences: { tasks: false, habits: false, goalSteps: true } }),
        NOW,
      ),
    ),
  ).toEqual(['First camp']);
});

test('goal steps show the next camp of each goal, and camps reached today count as done', () => {
  const content = widgetContent(
    day({
      preferences: { tasks: false, habits: false, goalSteps: true },
      goals: [
        goal('g', [
          { id: 's1', title: 'Pick schools', doneAt: new Date('2026-06-10T07:00:00Z') },
          { id: 's2', title: 'Ask for references', doneAt: null },
          { id: 's3', title: 'Submit', doneAt: null },
        ]),
      ],
    }),
    NOW,
  );

  expect(content.status === 'ready' && content.items).toEqual([
    { key: 'step-s2', title: 'Ask for references', note: 'Goal g', isUrgent: false },
  ]);
  expect(content).toMatchObject({ doneCount: 1 });
});

test("the day follows the user's time zone, so the list turns over at their midnight", () => {
  const habits = [habit('h')];
  const logs = [{ habitId: 'h', day: TODAY }];
  // 23:30 on the 10th in UTC is already the 11th in Auckland, where the habit isn't done yet.
  const lateEvening = new Date('2026-06-10T23:30:00Z');

  expect(titles(widgetContent(day({ habits, logs }), lateEvening))).toEqual([]);
  expect(
    titles(widgetContent(day({ habits, logs, timeZone: 'Pacific/Auckland' }), lateEvening)),
  ).toEqual(['Habit h']);
});

describe('loading', () => {
  async function widgetSources(auth?: Awaited<ReturnType<typeof createSignedInFake>>) {
    const { services } = fakeServices(auth ?? (await createSignedInFake()));
    return { ...services, widgetPreferences: new FakeWidgetPreferences() };
  }

  test('signed out, the widget asks the user to sign in', async () => {
    const auth = await createSignedInFake();
    const services = await widgetSources(auth);
    await auth.signOut();

    expect(await loadWidgetContent(services, NOW)).toEqual({ status: 'signedOut' });
  });

  test("signed in, it loads the user's own day with their preferences", async () => {
    const services = await widgetSources();
    await services.tasks.add({ title: 'Pay rent', dueDate: null, shared: false });
    await services.habits.add({
      title: 'Read',
      minutes: null,
      remindAt: '08:00',
      shared: false,
      timesPerWeek: null,
    });

    const content = await loadWidgetContent(services);
    expect(titles(content)).toEqual(['Read', 'Pay rent']);

    await services.widgetPreferences.save({ tasks: true, habits: false, goalSteps: false });
    expect(titles(await loadWidgetContent(services))).toEqual(['Pay rent']);
  });

  test("a streak that can't be loaded is left out; a day that can't be loaded fails", async () => {
    const services = await widgetSources();
    services.streaks.refresh = () => Promise.reject(new Error('offline'));

    expect(await loadWidgetContent(services)).toMatchObject({ status: 'ready', streak: null });

    services.tasks.listOpenOrDoneSince = () => Promise.reject(new Error('offline'));
    await expect(loadWidgetContent(services)).rejects.toThrow('offline');
  });
});
