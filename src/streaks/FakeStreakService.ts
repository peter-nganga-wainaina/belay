// Streaks worked out from a FakeHabitStore with the same rules as the database.

import { type FakeHabitStore } from '@/habits/FakeHabitsRepository';
import { localDate, type LocalDate } from '@/time/localDate';
import { FakeFreezeStore } from '@/xp/FakeFreezeStore';

import { type StreakService, type StreakSummary } from './Streak';
import { type DayStatus, settleStreak } from './streakRules';

type User = { id: string; timeZone: string; restDaysPerWeek: number };

/** Plays the rest_days table, shared by every user, and uses and refunds their freezes. */
export class FakeRestDayStore {
  private readonly byUser = new Map<string, LocalDate[]>();

  constructor(private readonly freezeStore: FakeFreezeStore = new FakeFreezeStore()) {}

  serviceFor(habitStore: FakeHabitStore, user: User): StreakService {
    return { refresh: async () => this.refresh(habitStore, user) };
  }

  private refresh(habitStore: FakeHabitStore, user: User): StreakSummary {
    const stored = this.freezeStore.listFor(user.id);
    const { restDays, freezes, ...summary } = settleStreak({
      today: localDate(new Date(), user.timeZone),
      allowance: user.restDaysPerWeek,
      restDays: this.byUser.get(user.id) ?? [],
      freezes: stored.map((freeze) => ({
        id: freeze.id,
        boughtOn: localDate(freeze.boughtAt, user.timeZone),
        usedOn: freeze.usedOn,
      })),
      dayStatus: (day) => dayStatus(habitStore, user, day),
    });
    this.byUser.set(user.id, restDays);
    freezes.forEach((freeze, index) => {
      stored[index]!.usedOn = freeze.usedOn;
    });
    return summary;
  }
}

function dayStatus(habitStore: FakeHabitStore, user: User, day: LocalDate): DayStatus {
  // A daily habit counts from the day it was added until the day before it was archived.
  // Weekly habits have their own progress and never count.
  const active = habitStore.habits.filter(
    (habit) =>
      habit.ownerId === user.id &&
      habit.timesPerWeek === null &&
      localDate(habit.createdAt, user.timeZone) <= day &&
      (habit.archivedAt === null || localDate(habit.archivedAt, user.timeZone) > day),
  );
  if (active.length === 0) return 'none';
  const logged = new Set(
    habitStore.logs.filter((log) => log.day === day).map((log) => log.habitId),
  );
  return active.every((habit) => logged.has(habit.id)) ? 'done' : 'missed';
}
