import { createSignedInFake } from '@/auth/testing/signedInFake';
import { type Habit } from '@/habits/Habit';
import { fakeServices } from '@/services/testing/fakeServices';
import { type Task } from '@/tasks/Task';

import { type PartnerDay } from '../PartnerDay';
import { partnerDayView } from '../partnerDayView';

// Sunday 7 June 2026, 20:49 in UTC: already Monday morning in Auckland.
const NOW = new Date('2026-06-07T20:49:00Z');

const habit = (id: string, changes: Partial<Habit> = {}): Habit => ({
  id,
  title: `Habit ${id}`,
  minutes: null,
  remindAt: '08:00',
  shared: true,
  timesPerWeek: null,
  createdAt: new Date('2026-01-01T00:00:00Z'),
  ...changes,
});

const task = (id: string, changes: Partial<Task> = {}): Task => ({
  id,
  title: `Task ${id}`,
  dueDate: null,
  shared: true,
  doneAt: null,
  createdAt: new Date('2026-06-01T00:00:00Z'),
  ...changes,
});

const day = (changes: Partial<PartnerDay> = {}): PartnerDay => ({
  name: 'Sam',
  timeZone: 'Pacific/Auckland',
  habits: [],
  logs: [],
  tasks: [],
  ...changes,
});

describe('the view', () => {
  test("lists the partner's habits and to-dos for their own day", () => {
    const view = partnerDayView(
      day({
        habits: [
          habit('run', { title: 'Morning run', remindAt: '06:30' }),
          habit('journal', { title: 'Journal', remindAt: '22:00' }),
          habit('gym', { title: 'Gym', timesPerWeek: 3 }),
        ],
        // Monday 8 June is today for Sam; Sunday's log is last week's.
        logs: [
          { habitId: 'run', day: '2026-06-08' },
          { habitId: 'journal', day: '2026-06-07' },
        ],
        tasks: [task('flights', { title: 'Book flights', dueDate: '2026-06-08' })],
      }),
      NOW,
      'UTC',
    );

    expect(view.today).toBe('2026-06-08');
    expect(view.everyDay.habits.map((h) => [h.title, h.isDone])).toEqual([
      ['Morning run', true],
      ['Journal', false],
    ]);
    expect(view.everyDay.doneCount).toBe(1);
    expect(view.thisWeek.map((h) => [h.title, h.doneThisWeek])).toEqual([['Gym', 0]]);
    expect(view.todo.open.map((t) => t.title)).toEqual(['Book flights']);
    expect(view.isEmpty).toBe(false);
  });

  test("names the partner's own date and time, and says when it's another day for them", () => {
    const view = partnerDayView(day(), NOW, 'UTC');

    expect(view.clock).toBe('Mon, Jun 8 · 08:49');
    expect(view.isOtherDay).toBe(true);
    expect(partnerDayView(day({ timeZone: 'UTC' }), NOW, 'UTC').isOtherDay).toBe(false);
  });

  test('to-dos checked off in their day still show, as done', () => {
    const view = partnerDayView(
      day({ tasks: [task('done', { doneAt: new Date('2026-06-07T19:00:00Z') })] }),
      NOW,
      'UTC',
    );

    expect(view.todo.done.map((t) => t.id)).toEqual(['done']);
    expect(view.isEmpty).toBe(false);
  });

  test('nothing shared makes an empty day', () => {
    expect(partnerDayView(day(), NOW, 'UTC').isEmpty).toBe(true);
  });
});

describe('loading, with the fakes', () => {
  async function pairedWithSam() {
    const fake = fakeServices(await createSignedInFake(), { name: 'Alex', timeZone: 'UTC' });
    const invite = await fake.partnershipStore
      .repositoryFor({ id: 'sam', name: 'Sam' })
      .createInvite();
    if (invite.status !== 'inviting') throw new Error('Expected an invite');
    await fake.services.partnership.join(invite.code);
    return fake;
  }

  test('without a partner there is no partner day', async () => {
    const { services } = fakeServices(await createSignedInFake());

    expect(await services.partnerDay.load(new Date())).toBeNull();
  });

  test("only the partner's shared habits, logs and to-dos come back, in their time zone", async () => {
    const fake = await pairedWithSam();
    fake.partnerProfile.timeZone = 'Asia/Tokyo';
    const samsHabits = fake.habitStore.repositoryFor('sam', 'Asia/Tokyo');
    const samsTasks = fake.taskStore.repositoryFor('sam');
    const newHabit = { minutes: null, remindAt: '07:00', timesPerWeek: null };
    const run = await samsHabits.add({ ...newHabit, title: 'Morning run', shared: true });
    const secret = await samsHabits.add({ ...newHabit, title: 'Private habit', shared: false });
    await samsTasks.add({ title: 'Book flights', dueDate: null, shared: true });
    await samsTasks.add({ title: 'Private to-do', dueDate: null, shared: false });
    const now = new Date();
    const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Tokyo' }).format(now);
    await samsHabits.setDoneOn(run.id, today, true);
    await samsHabits.setDoneOn(secret.id, today, true);

    const loaded = await fake.services.partnerDay.load(now);

    expect(loaded).toMatchObject({ name: 'Sam', timeZone: 'Asia/Tokyo' });
    expect(loaded!.habits.map((h) => h.title)).toEqual(['Morning run']);
    expect(loaded!.logs).toEqual([{ habitId: run.id, day: today }]);
    expect(loaded!.tasks.map((t) => t.title)).toEqual(['Book flights']);
  });
});
