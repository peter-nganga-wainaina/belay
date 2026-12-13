import { FakeHabitStore } from '@/habits/FakeHabitsRepository';
import { addDays, localDate } from '@/time/localDate';
import { FakeFreezeStore } from '@/xp/FakeFreezeStore';

import { FakeRestDayStore } from '../FakeStreakService';
import { describeStreakContract } from '../testing/streakContract';

const habitStore = new FakeHabitStore();
const restDays = new FakeRestDayStore();
let users = 0;

describeStreakContract('FakeStreakService', {
  newUser: async () => {
    const user = { id: `user-${++users}`, timeZone: 'UTC', restDaysPerWeek: 1 };
    return {
      habits: habitStore.repositoryFor(user.id, user.timeZone),
      streaks: restDays.serviceFor(habitStore, user),
    };
  },
});

describe('FakeRestDayStore with freezes', () => {
  const DAY = 24 * 60 * 60 * 1000;
  const today = localDate(new Date(), 'UTC');

  /** A user with no rest days, a habit added 5 days ago and done every day but yesterday. */
  async function setUp(freezeBoughtDaysAgo: number) {
    const habits = new FakeHabitStore();
    const freezes = new FakeFreezeStore();
    const user = { id: 'user-a', timeZone: 'UTC', restDaysPerWeek: 0 };
    const repository = habits.repositoryFor(user.id, user.timeZone);
    const { id } = await repository.add({
      title: 'Read',
      minutes: null,
      remindAt: '07:00',
      shared: true,
      timesPerWeek: null,
    });
    habits.habits.find((habit) => habit.id === id)!.createdAt = new Date(Date.now() - 5 * DAY);
    for (const back of [2, 3, 4, 5]) await repository.setDoneOn(id, addDays(today, -back), true);
    const freeze = freezes.add(user.id, 200, new Date(Date.now() - freezeBoughtDaysAgo * DAY));
    return { streaks: new FakeRestDayStore(freezes).serviceFor(habits, user), freeze };
  }

  test('a held freeze covers a missed day after its purchase and is marked used', async () => {
    const { streaks, freeze } = await setUp(3);

    const summary = await streaks.refresh();

    expect(summary.streak).toBe(4);
    expect(summary.days.at(-2)).toEqual({
      day: addDays(today, -1),
      state: 'rest',
      coveredBy: 'freeze',
    });
    expect(freeze.usedOn).toBe(addDays(today, -1));
  });

  test('a freeze bought today leaves yesterday missed', async () => {
    const { streaks, freeze } = await setUp(0);

    expect((await streaks.refresh()).streak).toBe(0);
    expect(freeze.usedOn).toBeNull();
  });
});
