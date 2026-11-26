// One description of how habit storage behaves, run against the fake (unit tests) and real
// Supabase with Row Level Security (integration tests).

import { addDays, localDate } from '@/time/localDate';

import { type HabitsRepository, type NewHabit } from '../Habit';

export type HabitsContractHarness = {
  /** Storage as seen by a brand-new signed-in user whose time zone is UTC. */
  newUser: () => Promise<HabitsRepository>;
};

const READ: NewHabit = { title: 'Read', minutes: 20, remindAt: '07:30', shared: true };
const today = () => localDate(new Date(), 'UTC');

export function describeHabitsContract(name: string, harness: HabitsContractHarness) {
  describe(`${name} follows the habits contract`, () => {
    test('an added habit is listed, with what was entered', async () => {
      const habits = await harness.newUser();

      const added = await habits.add(READ);

      expect(added).toMatchObject(READ);
      expect(await habits.listActive()).toEqual([added]);
    });

    test('a habit can have no duration and stay private', async () => {
      const habits = await harness.newUser();

      const added = await habits.add({ ...READ, minutes: null, shared: false });

      expect(added).toMatchObject({ minutes: null, shared: false });
    });

    test('a blank title is refused', async () => {
      const habits = await harness.newUser();

      await expect(habits.add({ ...READ, title: ' ' })).rejects.toThrow();
      expect(await habits.listActive()).toEqual([]);
    });

    test('marking a habit done today logs that day', async () => {
      const habits = await harness.newUser();
      const { id } = await habits.add(READ);

      await habits.setDoneOn(id, today(), true);

      expect(await habits.listLogsSince(today())).toEqual([{ habitId: id, day: today() }]);
    });

    test('marking done twice keeps a single log', async () => {
      const habits = await harness.newUser();
      const { id } = await habits.add(READ);

      await habits.setDoneOn(id, today(), true);
      await habits.setDoneOn(id, today(), true);

      expect(await habits.listLogsSince(today())).toHaveLength(1);
    });

    test('marking not done removes the log', async () => {
      const habits = await harness.newUser();
      const { id } = await habits.add(READ);
      await habits.setDoneOn(id, today(), true);

      await habits.setDoneOn(id, today(), false);

      expect(await habits.listLogsSince(today())).toEqual([]);
    });

    test('logs before the first day asked for are left out', async () => {
      const habits = await harness.newUser();
      const { id } = await habits.add(READ);
      await habits.setDoneOn(id, addDays(today(), -3), true);

      expect(await habits.listLogsSince(addDays(today(), -2))).toEqual([]);
      expect(await habits.listLogsSince(addDays(today(), -3))).toHaveLength(1);
    });

    test('a day that has not started yet cannot be logged', async () => {
      const habits = await harness.newUser();
      const { id } = await habits.add(READ);

      // Two days ahead is in the future in every time zone on Earth.
      await expect(habits.setDoneOn(id, addDays(today(), 2), true)).rejects.toThrow();
    });

    test("another user's habits and logs are never listed", async () => {
      const mine = await harness.newUser();
      const theirs = await harness.newUser();
      const { id } = await theirs.add(READ);
      await theirs.setDoneOn(id, today(), true);

      expect(await mine.listActive()).toEqual([]);
      expect(await mine.listLogsSince(today())).toEqual([]);
    });

    test("logging another user's habit fails", async () => {
      const mine = await harness.newUser();
      const theirs = await harness.newUser();
      const { id } = await theirs.add(READ);

      await expect(mine.setDoneOn(id, today(), true)).rejects.toThrow();
      expect(await theirs.listLogsSince(today())).toEqual([]);
    });
  });
}
