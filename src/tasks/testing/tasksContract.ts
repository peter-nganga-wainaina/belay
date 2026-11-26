// One description of how task storage behaves, run against the fake (unit tests) and real
// Supabase with Row Level Security (integration tests).

import { type TasksRepository } from '../Task';

export type TasksContractHarness = {
  /** Storage as seen by a brand-new signed-in user. Users in one test share a backend. */
  newUser: () => Promise<TasksRepository>;
};

const HOUR_MS = 60 * 60 * 1000;
const longAgo = () => new Date(Date.now() - 24 * HOUR_MS);
const inAnHour = () => new Date(Date.now() + HOUR_MS);

export function describeTasksContract(name: string, harness: TasksContractHarness) {
  describe(`${name} follows the tasks contract`, () => {
    test('an added task is listed as open, with what was entered', async () => {
      const tasks = await harness.newUser();

      const added = await tasks.add({
        title: 'Book a dentist',
        dueDate: '2026-12-03',
        shared: true,
      });

      expect(added).toMatchObject({ title: 'Book a dentist', dueDate: '2026-12-03', shared: true });
      expect(added.doneAt).toBeNull();
      expect(await tasks.listOpenOrDoneSince(longAgo())).toEqual([added]);
    });

    test('a task can have no due date and stay private', async () => {
      const tasks = await harness.newUser();

      const added = await tasks.add({ title: 'Someday', dueDate: null, shared: false });

      expect(added).toMatchObject({ dueDate: null, shared: false });
    });

    test('a blank title is refused', async () => {
      const tasks = await harness.newUser();

      await expect(tasks.add({ title: '   ', dueDate: null, shared: false })).rejects.toThrow();
      expect(await tasks.listOpenOrDoneSince(longAgo())).toEqual([]);
    });

    test('checking a task off records when, and it stays listed for that day', async () => {
      const tasks = await harness.newUser();
      const { id } = await tasks.add({ title: 'Call the bank', dueDate: null, shared: false });

      const done = await tasks.setDone(id, true);

      expect(done.doneAt).toBeInstanceOf(Date);
      expect(Math.abs(done.doneAt!.getTime() - Date.now())).toBeLessThan(60_000);
      expect(await tasks.listOpenOrDoneSince(longAgo())).toEqual([done]);
    });

    test('a task checked off before the cut-off is no longer listed', async () => {
      const tasks = await harness.newUser();
      const { id } = await tasks.add({ title: 'Call the bank', dueDate: null, shared: false });
      await tasks.setDone(id, true);

      expect(await tasks.listOpenOrDoneSince(inAnHour())).toEqual([]);
    });

    test('reopening a task makes it open again', async () => {
      const tasks = await harness.newUser();
      const { id } = await tasks.add({ title: 'Call the bank', dueDate: null, shared: false });
      await tasks.setDone(id, true);

      const reopened = await tasks.setDone(id, false);

      expect(reopened.doneAt).toBeNull();
      expect(await tasks.listOpenOrDoneSince(inAnHour())).toEqual([reopened]);
    });

    test("another user's tasks are never listed", async () => {
      const mine = await harness.newUser();
      const theirs = await harness.newUser();
      await theirs.add({ title: 'Their task', dueDate: null, shared: true });

      expect(await mine.listOpenOrDoneSince(longAgo())).toEqual([]);
    });

    test("checking off another user's task fails and leaves it open", async () => {
      const mine = await harness.newUser();
      const theirs = await harness.newUser();
      const { id } = await theirs.add({ title: 'Their task', dueDate: null, shared: true });

      await expect(mine.setDone(id, true)).rejects.toThrow();
      expect((await theirs.listOpenOrDoneSince(inAnHour()))[0].doneAt).toBeNull();
    });

    test('editing a task changes what was entered and keeps it checked off', async () => {
      const tasks = await harness.newUser();
      const { id } = await tasks.add({ title: 'Call the bank', dueDate: null, shared: true });
      const done = await tasks.setDone(id, true);

      const edited = await tasks.update(id, {
        title: 'Call the bank about fees',
        dueDate: '2026-12-10',
        shared: false,
      });

      expect(edited).toEqual({
        ...done,
        title: 'Call the bank about fees',
        dueDate: '2026-12-10',
        shared: false,
      });
      expect(await tasks.listOpenOrDoneSince(longAgo())).toEqual([edited]);
    });

    test('an edit can clear the due date and leaves out fields unchanged', async () => {
      const tasks = await harness.newUser();
      const added = await tasks.add({
        title: 'Renew passport',
        dueDate: '2026-12-03',
        shared: true,
      });

      const edited = await tasks.update(added.id, { dueDate: null });

      expect(edited).toEqual({ ...added, dueDate: null });
    });

    test('an edit to a blank title is refused and changes nothing', async () => {
      const tasks = await harness.newUser();
      const added = await tasks.add({ title: 'Renew passport', dueDate: null, shared: true });

      await expect(tasks.update(added.id, { title: '  ', shared: false })).rejects.toThrow();
      expect(await tasks.listOpenOrDoneSince(longAgo())).toEqual([added]);
    });

    test('a removed task is no longer listed', async () => {
      const tasks = await harness.newUser();
      const kept = await tasks.add({ title: 'Keep me', dueDate: null, shared: false });
      const { id } = await tasks.add({ title: 'Remove me', dueDate: null, shared: false });

      await tasks.remove(id);

      expect(await tasks.listOpenOrDoneSince(longAgo())).toEqual([kept]);
    });

    test('removing a task that is already gone fails', async () => {
      const tasks = await harness.newUser();
      const { id } = await tasks.add({ title: 'Remove me', dueDate: null, shared: false });
      await tasks.remove(id);

      await expect(tasks.remove(id)).rejects.toThrow();
    });

    test("editing or removing another user's task fails and leaves it as it was", async () => {
      const mine = await harness.newUser();
      const theirs = await harness.newUser();
      const theirTask = await theirs.add({ title: 'Their task', dueDate: null, shared: true });

      await expect(mine.update(theirTask.id, { title: 'Hijacked' })).rejects.toThrow();
      await expect(mine.remove(theirTask.id)).rejects.toThrow();
      expect(await theirs.listOpenOrDoneSince(longAgo())).toEqual([theirTask]);
    });
  });
}
