// One description of how XP is counted, run against the fake (unit tests) and real Supabase
// (integration tests). That the partner's things don't count is covered by pgTAP.

import { type GoalsRepository } from '@/goals/Goal';
import { type HabitsRepository } from '@/habits/Habit';
import { type TasksRepository } from '@/tasks/Task';
import { addDays, localDate } from '@/time/localDate';

import { FREEZE_COST, type XpRepository } from '../Xp';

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

/** Finishes enough to-dos to earn `xp`. */
async function earn(tasks: TasksRepository, xp: number) {
  for (let i = 0; i < xp / 10; i++) {
    const task = await tasks.add({ title: `To-do ${i}`, dueDate: null, shared: false });
    await tasks.setDone(task.id, true);
  }
}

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

    test('a new wallet is empty and holds no freezes', async () => {
      const { xp } = await harness.newUser();

      expect(await xp.getWallet()).toEqual({ earned: 0, spent: 0, balance: 0, freezesHeld: 0 });
    });

    test('a freeze is refused without the XP for it', async () => {
      const { tasks, xp } = await harness.newUser();
      await earn(tasks, FREEZE_COST - 10);

      expect(await xp.buyFreeze()).toEqual({
        status: 'short',
        wallet: { earned: 190, spent: 0, balance: 190, freezesHeld: 0 },
      });
    });

    test('buying a freeze spends XP without taking any from what was earned', async () => {
      const { tasks, xp } = await harness.newUser();
      await earn(tasks, FREEZE_COST + 10);

      expect(await xp.buyFreeze()).toEqual({
        status: 'bought',
        wallet: { earned: 210, spent: 200, balance: 10, freezesHeld: 1 },
      });
      expect(await xp.getMine()).toBe(210);
    });

    test('a third freeze is refused while two are held', async () => {
      const { tasks, xp } = await harness.newUser();
      await earn(tasks, 3 * FREEZE_COST);
      await xp.buyFreeze();
      await xp.buyFreeze();

      const third = await xp.buyFreeze();

      expect(third.status).toBe('full');
      expect(third.wallet).toEqual({ earned: 600, spent: 400, balance: 200, freezesHeld: 2 });
    });
  });
}
