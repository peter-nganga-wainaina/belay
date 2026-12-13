import { createSignedInFake } from '@/auth/testing/signedInFake';
import { fakeServices } from '@/services/testing/fakeServices';

import { goalsTool, habitsTool, partnerTool, todosTool } from '../readTools';

// Wednesday 10 June 2026.
const NOW = new Date('2026-06-10T12:00:00Z');

beforeEach(() => jest.useFakeTimers({ now: NOW }));
afterEach(() => jest.useRealTimers());

const habit = { minutes: 20, remindAt: '08:00', shared: false, timesPerWeek: null };

async function signedIn() {
  return fakeServices(await createSignedInFake());
}

describe('list_goals', () => {
  it('lists each goal with its steps in climbing order and which comes next', async () => {
    const { services } = await signedIn();
    const goal = await services.goals.create({
      title: 'Run a 10k',
      shared: true,
      firstStep: 'Buy shoes',
    });
    await services.goals.addStep(goal.id, 'Pick a race');
    await services.goals.completeStep(goal.steps[0]!.id);

    const { goals } = await goalsTool.run({}, services, NOW);

    expect(goals).toEqual([
      {
        id: goal.id,
        title: 'Run a 10k',
        shared: true,
        isFinished: false,
        steps: [
          { id: goal.steps[0]!.id, title: 'Buy shoes', doneOn: '2026-06-10', isNext: false },
          { id: expect.any(String), title: 'Pick a race', doneOn: null, isNext: true },
        ],
      },
    ]);
  });
});

describe('list_habits', () => {
  it('lists habits with the days done this week, and the last seven days of the streak', async () => {
    const { services } = await signedIn();
    const read = await services.habits.add({ ...habit, title: 'Read' });
    await services.habits.setDoneOn(read.id, '2026-06-09', true);
    await services.habits.setDoneOn(read.id, '2026-06-10', true);

    const result = await habitsTool.run({}, services, NOW);

    expect(result.habits).toEqual([
      {
        id: read.id,
        title: 'Read',
        repeats: 'every day',
        remindAt: '08:00',
        minutes: 20,
        shared: false,
        doneOnThisWeek: ['2026-06-09', '2026-06-10'],
      },
    ]);
    expect(result.streak).toBe(1);
    expect(result.lastSevenDays.at(-1)).toEqual({ day: '2026-06-10', state: 'done' });
  });

  it('says how often a weekly habit repeats', async () => {
    const { services } = await signedIn();
    await services.habits.add({ ...habit, title: 'Swim', timesPerWeek: 3 });
    const { habits } = await habitsTool.run({}, services, NOW);
    expect(habits[0]!.repeats).toBe('3 times a week');
  });
});

describe('list_todos', () => {
  it('lists open to-dos, soonest first, and those done in the days asked for', async () => {
    const { services } = await signedIn();
    const later = await services.tasks.add({ title: 'Later', dueDate: null, shared: false });
    const soon = await services.tasks.add({ title: 'Soon', dueDate: '2026-06-11', shared: false });
    const done = await services.tasks.add({ title: 'Done', dueDate: null, shared: true });
    await services.tasks.setDone(done.id, true);

    jest.setSystemTime(new Date('2026-06-12T12:00:00Z'));
    const weekLater = await todosTool.run({ doneInLastDays: 7 }, services, new Date());
    const today = await todosTool.run({ doneInLastDays: 1 }, services, new Date());

    expect(weekLater.open.map((todo) => todo.id)).toEqual([soon.id, later.id]);
    expect(weekLater.open[0]).toEqual({
      id: soon.id,
      title: 'Soon',
      dueDate: '2026-06-11',
      due: 'Was due yesterday',
      shared: false,
    });
    expect(weekLater.done).toEqual([
      { id: done.id, title: 'Done', doneOn: '2026-06-10', shared: true },
    ]);
    expect(today.done).toEqual([]);
  });

  it('looks back a week unless told otherwise', () => {
    expect(todosTool.input.parse({})).toEqual({ doneInLastDays: 7 });
  });
});

describe('get_partner', () => {
  it('says so when the user has no partner', async () => {
    const { services } = await signedIn();
    expect(await partnerTool.run({}, services, NOW)).toEqual({ partner: null });
  });

  it('shows what the partner shares, and nothing they keep private', async () => {
    const fake = await signedIn();
    const invite = await fake.partnershipStore
      .repositoryFor({ id: 'sam', name: 'Sam' })
      .createInvite();
    if (invite.status !== 'inviting') throw new Error('Expected an invite');
    await fake.services.partnership.join(invite.code);
    const samsTasks = fake.taskStore.repositoryFor('sam');
    await samsTasks.add({ title: 'Book flights', dueDate: null, shared: true });
    await samsTasks.add({ title: 'Secret to-do', dueDate: null, shared: false });
    const samsGoals = fake.goalStore.repositoryFor('sam');
    await samsGoals.create({ title: 'Learn Welsh', shared: true, firstStep: 'Pick a course' });
    await samsGoals.create({ title: 'Secret goal', shared: false, firstStep: 'Secret step' });

    const { partner } = await partnerTool.run({}, fake.services, NOW);

    expect(partner).toMatchObject({
      name: 'Sam',
      date: '2026-06-10',
      todosLeft: [{ title: 'Book flights' }],
      sharedGoals: [{ title: 'Learn Welsh' }],
      privateGoalCount: 1,
    });
    expect(JSON.stringify(partner)).not.toContain('Secret');
  });
});
