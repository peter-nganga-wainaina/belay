import { createSignedInFake } from '@/auth/testing/signedInFake';
import { fakeServices } from '@/services/testing/fakeServices';

import {
  addGoalStepTool,
  addGoalTool,
  addHabitTool,
  addTodoTool,
  completeGoalStepTool,
  editGoalStepTool,
  editGoalTool,
  editHabitTool,
  editTodoTool,
  moveGoalStepTool,
  setHabitDoneTool,
  setTodoDoneTool,
} from '../changeTools';

// 23:30 on Wednesday 10 June in Los Angeles, already Thursday in UTC.
const NOW = new Date('2026-06-11T06:30:00Z');

beforeEach(() => jest.useFakeTimers({ now: NOW }));
afterEach(() => jest.useRealTimers());

async function signedIn() {
  return fakeServices(await createSignedInFake(), {
    name: 'Alex',
    timeZone: 'America/Los_Angeles',
  });
}

describe('ticking', () => {
  it("ticks a habit for the user's own today, and unticks it", async () => {
    const { services } = await signedIn();
    const habit = await services.habits.add({
      title: 'Read',
      minutes: null,
      remindAt: '19:00',
      shared: false,
      timesPerWeek: null,
    });

    const ticked = await setHabitDoneTool.run({ habitId: habit.id, done: true }, services, NOW);
    expect(ticked).toEqual({ id: habit.id, title: 'Read', day: '2026-06-10', done: true });
    expect(await services.habits.listLogsSince('2026-06-01')).toEqual([
      { habitId: habit.id, day: '2026-06-10' },
    ]);

    await setHabitDoneTool.run({ habitId: habit.id, done: false }, services, NOW);
    expect(await services.habits.listLogsSince('2026-06-01')).toEqual([]);
  });

  it.each([true, false])('refuses a habit that is not the user’s (done: %s)', async (done) => {
    const { services, habitStore } = await signedIn();
    const theirs = await habitStore.repositoryFor('sam', 'UTC').add({
      title: 'Gym',
      minutes: null,
      remindAt: '19:00',
      shared: true,
      timesPerWeek: null,
    });
    await expect(setHabitDoneTool.run({ habitId: theirs.id, done }, services, NOW)).rejects.toThrow(
      "isn't one of the user's habits",
    );
  });

  it('ticks a to-do and reopens it', async () => {
    const { services } = await signedIn();
    const todo = await services.tasks.add({ title: 'Call bank', dueDate: null, shared: false });

    expect(await setTodoDoneTool.run({ todoId: todo.id, done: true }, services, NOW)).toMatchObject(
      { id: todo.id, done: true },
    );
    expect(
      await setTodoDoneTool.run({ todoId: todo.id, done: false }, services, NOW),
    ).toMatchObject({ id: todo.id, done: false });
  });

  it('completes the next step of a goal and shows the goal as it now stands', async () => {
    const { services } = await signedIn();
    const goal = await services.goals.create({ title: 'Run', shared: false, firstStep: 'Shoes' });
    await services.goals.addStep(goal.id, 'Race');

    const result = await completeGoalStepTool.run({ stepId: goal.steps[0]!.id }, services, NOW);

    expect(result.steps).toMatchObject([
      { title: 'Shoes', doneOn: '2026-06-10' },
      { title: 'Race', doneOn: null, isNext: true },
    ]);
  });
});

describe('adding', () => {
  it('keeps new things private unless asked to share them', () => {
    expect(addTodoTool.input.parse({ title: 'a' }).shared).toBe(false);
    expect(addHabitTool.input.parse({ title: 'a' }).shared).toBe(false);
    expect(addGoalTool.input.parse({ title: 'a', firstStep: 'b' }).shared).toBe(false);
  });

  it('adds a to-do with a due date', async () => {
    const { services } = await signedIn();
    const input = addTodoTool.input.parse({ title: ' Book flights ', dueDate: '2026-06-12' });

    expect(await addTodoTool.run(input, services, NOW)).toEqual({
      id: expect.any(String),
      title: 'Book flights',
      dueDate: '2026-06-12',
      shared: false,
      done: false,
    });
  });

  it('adds a habit every day at 19:00 unless told otherwise', async () => {
    const { services } = await signedIn();
    const added = await addHabitTool.run(
      addHabitTool.input.parse({ title: 'Read' }),
      services,
      NOW,
    );
    expect(added).toMatchObject({ title: 'Read', repeats: 'every day', remindAt: '19:00' });
  });

  it('adds a goal, then a step at its top', async () => {
    const { services } = await signedIn();
    const goal = await addGoalTool.run(
      { title: 'Run', firstStep: 'Shoes', shared: true },
      services,
      NOW,
    );
    const after = await addGoalStepTool.run({ goalId: goal.id, title: 'Race' }, services, NOW);
    expect(after.shared).toBe(true);
    expect(after.steps.map((step) => step.title)).toEqual(['Shoes', 'Race']);
  });

  it.each([
    ['a blank title', { title: '  ' }],
    ['a date that does not exist', { title: 'a', dueDate: '2026-02-30' }],
  ])('refuses %s', (_, input) => {
    expect(addTodoTool.input.safeParse(input).success).toBe(false);
  });
});

describe('editing', () => {
  it('changes only what was asked about a to-do, and can clear its date', async () => {
    const { services } = await signedIn();
    const todo = await services.tasks.add({ title: 'A', dueDate: '2026-06-12', shared: true });

    expect(await editTodoTool.run({ todoId: todo.id, title: 'B' }, services, NOW)).toMatchObject({
      title: 'B',
      dueDate: '2026-06-12',
      shared: true,
    });
    expect(await editTodoTool.run({ todoId: todo.id, dueDate: null }, services, NOW)).toMatchObject(
      { title: 'B', dueDate: null },
    );
  });

  it("changes a habit's reminder and leaves the rest", async () => {
    const { services } = await signedIn();
    const habit = await addHabitTool.run(
      addHabitTool.input.parse({ title: 'Swim', timesPerWeek: 2 }),
      services,
      NOW,
    );
    expect(
      await editHabitTool.run({ habitId: habit.id, remindAt: '07:30' }, services, NOW),
    ).toMatchObject({ title: 'Swim', remindAt: '07:30', repeats: '2 times a week' });
  });

  it('renames a goal and its steps, and reorders steps', async () => {
    const { services } = await signedIn();
    const goal = await services.goals.create({ title: 'Run', shared: false, firstStep: 'One' });
    await services.goals.addStep(goal.id, 'Two');

    await editGoalTool.run({ goalId: goal.id, title: 'Run far' }, services, NOW);
    await editGoalStepTool.run({ stepId: goal.steps[0]!.id, title: 'First' }, services, NOW);
    const result = await moveGoalStepTool.run(
      { stepId: goal.steps[0]!.id, direction: 'later' },
      services,
      NOW,
    );

    expect(result.title).toBe('Run far');
    expect(result.steps.map((step) => step.title)).toEqual(['Two', 'First']);
  });
});
