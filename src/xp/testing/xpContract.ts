// One description of how XP is counted, run against the fake (unit tests) and real Supabase
// (integration tests). That the partner's things don't count is covered by pgTAP.

import { type GoalsRepository } from '@/goals/Goal';
import { type HabitsRepository } from '@/habits/Habit';
import { type TasksRepository } from '@/tasks/Task';
import { addDays, localDate } from '@/time/localDate';

import { type XpRepository } from '../Xp';

export type XpContractHarness = {
  /** A brand-new signed-in user in UTC. */
  newUser: () => Promise<{
    habits: HabitsRepository;
    tasks: TasksRepository;
    goals: GoalsRepository;
    xp: XpRepository;
  }>;
};

const today = () => localDate(new Date(), 'UTC');
const READ = { title: 'Read', minutes: null, remindAt: '07:00', shared: true, timesPerWeek: null };

export function describeXpContract(name: string, harness: XpContractHarness) {
  describe(`${name} follows the XP contract`, () => {
    test('a new user has no XP', async () => {
      const { xp } = await harness.newUser();

      expect(await xp.getMine()).toBe(0);
    });

    test('each habit tick, on any day, is worth 10', async () => {
      const { habits, xp } = await harness.newUser();
      const { id } = await habits.add(READ);
      await habits.setDoneOn(id, today(), true);
      await habits.setDoneOn(id, addDays(today(), -1), true);

      expect(await xp.getMine()).toBe(20);
    });

    test('a finished to-do is worth 10, and an open one nothing', async () => {
      const { tasks, xp } = await harness.newUser();
      const done = await tasks.add({ title: 'Call the bank', dueDate: null, shared: true });
      await tasks.add({ title: 'Buy paint', dueDate: null, shared: true });
      await tasks.setDone(done.id, true);

      expect(await xp.getMine()).toBe(10);
    });

    test('a finished camp is worth 10, and one still to climb nothing', async () => {
      const { goals, xp } = await harness.newUser();
      const goal = await goals.create({
        title: 'Plan the trip',
        shared: true,
        firstStep: 'Pick dates',
      });
      await goals.addStep(goal.id, 'Book flights');
      const [first] = (await goals.listMine()).find((g) => g.id === goal.id)!.steps;
      await goals.completeStep(first!.id);

      expect(await xp.getMine()).toBe(10);
    });

    test('undoing something takes its XP back', async () => {
      const { habits, tasks, xp } = await harness.newUser();
      const { id } = await habits.add(READ);
      await habits.setDoneOn(id, today(), true);
      const task = await tasks.add({ title: 'Call the bank', dueDate: null, shared: true });
      await tasks.setDone(task.id, true);

      await habits.setDoneOn(id, today(), false);
      await tasks.setDone(task.id, false);

      expect(await xp.getMine()).toBe(0);
    });
  });
}
