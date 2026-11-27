// One description of how habit storage behaves, run against the fake (unit tests) and real
// Supabase with Row Level Security (integration tests).

import { addDays, localDate } from '@/time/localDate';

import { type HabitsRepository, type NewHabit } from '../Habit';

export type HabitsContractHarness = {
  /** Storage as seen by a brand-new signed-in user whose time zone is UTC. */
  newUser: () => Promise<HabitsRepository>;
};

const READ: NewHabit = {
  title: 'Read',
  minutes: 20,
  remindAt: '07:30',
  shared: true,
  timesPerWeek: null,
};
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

    test('a habit can repeat a number of times a week', async () => {
      const habits = await harness.newUser();

      const added = await habits.add({ ...READ, title: 'Gym', timesPerWeek: 4 });

      expect(added.timesPerWeek).toBe(4);
      expect(await habits.listActive()).toEqual([added]);
    });

    test('a weekly habit needs between 1 and 6 times a week', async () => {
      const habits = await harness.newUser();

      await expect(habits.add({ ...READ, timesPerWeek: 0 })).rejects.toThrow();
      await expect(habits.add({ ...READ, timesPerWeek: 7 })).rejects.toThrow();
      expect(await habits.listActive()).toEqual([]);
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

    test('editing a habit changes what was entered', async () => {
      const habits = await harness.newUser();
      const added = await habits.add(READ);
      const changes = { title: 'Read a chapter', minutes: 45, remindAt: '21:15', shared: false };

      const edited = await habits.update(added.id, changes);

      expect(edited).toEqual({ ...added, ...changes });
      expect(await habits.listActive()).toEqual([edited]);
    });

    test('an edit can clear the length and leaves out fields unchanged', async () => {
      const habits = await harness.newUser();
      const added = await habits.add(READ);

      const edited = await habits.update(added.id, { minutes: null });

      expect(edited).toEqual({ ...added, minutes: null });
    });

    test('an edit to a blank title is refused and changes nothing', async () => {
      const habits = await harness.newUser();
      const added = await habits.add(READ);

      await expect(habits.update(added.id, { title: ' ', minutes: 5 })).rejects.toThrow();
      expect(await habits.listActive()).toEqual([added]);
    });

    test('an archived habit is no longer listed, but its logs stay', async () => {
      const habits = await harness.newUser();
      const kept = await habits.add({ ...READ, title: 'Stretch' });
      const { id } = await habits.add(READ);
      await habits.setDoneOn(id, today(), true);

      await habits.archive(id);

      expect(await habits.listActive()).toEqual([kept]);
      expect(await habits.listLogsSince(today())).toEqual([{ habitId: id, day: today() }]);
    });

    test('archiving a habit twice fails', async () => {
      const habits = await harness.newUser();
      const { id } = await habits.add(READ);
      await habits.archive(id);

      await expect(habits.archive(id)).rejects.toThrow();
    });

    test("editing or archiving another user's habit fails and leaves it as it was", async () => {
      const mine = await harness.newUser();
      const theirs = await harness.newUser();
      const theirHabit = await theirs.add(READ);

      await expect(mine.update(theirHabit.id, { title: 'Hijacked' })).rejects.toThrow();
      await expect(mine.archive(theirHabit.id)).rejects.toThrow();
      expect(await theirs.listActive()).toEqual([theirHabit]);
    });
  });
}
