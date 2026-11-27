// One description of how streaks behave, run against the fake (unit tests) and real
// Supabase (integration tests). Habits can only be created "now" through the app, so the
// longer histories and rest-day rules are covered by streakRules tests and pgTAP.

import { type HabitsRepository } from '@/habits/Habit';
import { localDate } from '@/time/localDate';

import { type StreakService } from '../Streak';

export type StreakContractHarness = {
  /** A brand-new signed-in user in UTC, with the default one rest day a week. */
  newUser: () => Promise<{ habits: HabitsRepository; streaks: StreakService }>;
};

const today = () => localDate(new Date(), 'UTC');
const READ = { title: 'Read', minutes: null, remindAt: '07:00', shared: true, timesPerWeek: null };

export function describeStreakContract(name: string, harness: StreakContractHarness) {
  describe(`${name} follows the streak contract`, () => {
    test('a new user has no streak, a week of empty days and a rest day', async () => {
      const { streaks } = await harness.newUser();

      const summary = await streaks.refresh();

      expect(summary.streak).toBe(0);
      expect(summary.restDaysLeft).toBe(1);
      expect(summary.days).toHaveLength(7);
      expect(summary.days.at(-1)).toEqual({ day: today(), state: 'none' });
    });

    test('a habit not yet done leaves today open', async () => {
      const { habits, streaks } = await harness.newUser();
      await habits.add(READ);

      const summary = await streaks.refresh();

      expect(summary.streak).toBe(0);
      expect(summary.days.at(-1)).toEqual({ day: today(), state: 'open' });
    });

    test('doing every habit today starts a streak', async () => {
      const { habits, streaks } = await harness.newUser();
      const { id } = await habits.add(READ);
      await habits.setDoneOn(id, today(), true);

      const summary = await streaks.refresh();

      expect(summary.streak).toBe(1);
      expect(summary.days.at(-1)).toEqual({ day: today(), state: 'done' });
    });

    test('a weekly habit not done today leaves the day done', async () => {
      const { habits, streaks } = await harness.newUser();
      const { id } = await habits.add(READ);
      await habits.add({ ...READ, title: 'Gym', timesPerWeek: 4 });
      await habits.setDoneOn(id, today(), true);

      const summary = await streaks.refresh();

      expect(summary.streak).toBe(1);
      expect(summary.days.at(-1)).toEqual({ day: today(), state: 'done' });
    });

    test('one habit left undone keeps today open', async () => {
      const { habits, streaks } = await harness.newUser();
      const { id } = await habits.add(READ);
      await habits.add({ ...READ, title: 'Stretch' });
      await habits.setDoneOn(id, today(), true);

      expect((await streaks.refresh()).streak).toBe(0);
    });

    test('an archived habit no longer counts towards today', async () => {
      const { habits, streaks } = await harness.newUser();
      const { id } = await habits.add(READ);
      const stretch = await habits.add({ ...READ, title: 'Stretch' });
      await habits.setDoneOn(id, today(), true);

      await habits.archive(stretch.id);

      expect((await streaks.refresh()).streak).toBe(1);
    });

    test("another user's habits never count", async () => {
      const mine = await harness.newUser();
      const theirs = await harness.newUser();
      const { id } = await theirs.habits.add(READ);
      await theirs.habits.setDoneOn(id, today(), true);

      expect((await mine.streaks.refresh()).streak).toBe(0);
    });
  });
}
