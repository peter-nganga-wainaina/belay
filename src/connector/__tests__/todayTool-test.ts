import { createSignedInFake } from '@/auth/testing/signedInFake';
import { fakeServices } from '@/services/testing/fakeServices';

import { todayTool } from '../todayTool';

// Wednesday 10 June 2026. 23:30 in UTC is already Thursday in Tokyo.
const NOW = new Date('2026-06-10T23:30:00Z');

beforeEach(() => jest.useFakeTimers({ now: NOW }));
afterEach(() => jest.useRealTimers());

async function signedIn(timeZone = 'UTC') {
  const { services } = fakeServices(await createSignedInFake(), { name: 'Alex', timeZone });
  return services;
}

const dailyHabit = { minutes: 20, remindAt: '08:00', shared: false, timesPerWeek: null };

describe('get_today', () => {
  it('lists what is left in each of Today’s lists, with the ids needed to tick things off', async () => {
    const services = await signedIn();
    const read = await services.habits.add({ ...dailyHabit, title: 'Read' });
    const swim = await services.habits.add({ ...dailyHabit, title: 'Swim', timesPerWeek: 3 });
    const goal = await services.goals.create({
      title: 'Run a 10k',
      shared: true,
      firstStep: 'Buy shoes',
    });
    const call = await services.tasks.add({
      title: 'Call bank',
      dueDate: '2026-06-10',
      shared: true,
    });

    const today = await todayTool.run({}, services, NOW);

    expect(today.left).toEqual({
      dailyHabits: [{ id: read.id, title: 'Read', when: '08:00 · 20 min', shared: false }],
      weeklyHabits: [
        {
          id: swim.id,
          title: 'Swim',
          when: '08:00 · 20 min',
          doneThisWeek: 0,
          timesPerWeek: 3,
          shared: false,
        },
      ],
      goalSteps: [
        {
          id: goal.steps[0]!.id,
          title: 'Buy shoes',
          goal: 'Run a 10k',
          goalId: goal.id,
          shared: true,
        },
      ],
      todos: [
        { id: call.id, title: 'Call bank', dueDate: '2026-06-10', due: 'Due today', shared: true },
      ],
    });
  });

  it('moves what is finished today from left to done', async () => {
    const services = await signedIn();
    const read = await services.habits.add({ ...dailyHabit, title: 'Read' });
    const call = await services.tasks.add({ title: 'Call bank', dueDate: null, shared: false });
    const goal = await services.goals.create({
      title: 'Run',
      shared: false,
      firstStep: 'Buy shoes',
    });
    await services.habits.setDoneOn(read.id, '2026-06-10', true);
    await services.tasks.setDone(call.id, true);
    await services.goals.completeStep(goal.steps[0]!.id);

    const today = await todayTool.run({}, services, NOW);

    expect(today.left).toEqual({ dailyHabits: [], weeklyHabits: [], goalSteps: [], todos: [] });
    expect(today.done).toEqual({
      habits: [{ id: read.id, title: 'Read' }],
      goalSteps: [{ title: 'Buy shoes', goal: 'Run' }],
      todos: [{ id: call.id, title: 'Call bank' }],
    });
    expect(today.streak).toBe(1);
  });

  it('uses the day in the user’s own time zone', async () => {
    const today = await todayTool.run({}, await signedIn('Asia/Tokyo'), NOW);
    expect(today.date).toBe('2026-06-11');
    expect(today.weekday).toBe('Thursday');
  });
});
