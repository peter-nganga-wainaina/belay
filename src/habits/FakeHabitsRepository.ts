// In-memory habit storage for tests. FakeHabitStore plays the database (shared by every
// user); each repository sees it as one signed-in user would under Row Level Security.

import { localDate, type LocalDate } from '@/time/localDate';

import {
  type Habit,
  type HabitChanges,
  type HabitLog,
  type HabitsRepository,
  type NewHabit,
} from './Habit';

type StoredHabit = Habit & { ownerId: string; archivedAt: Date | null };

export class FakeHabitStore {
  readonly habits: StoredHabit[] = [];
  readonly logs: HabitLog[] = [];
  private nextId = 1;

  /** `timeZone` is the user's profile time zone, which decides what "today" is. */
  repositoryFor(userId: string, timeZone: string): HabitsRepository {
    return new FakeHabitsRepository(this, userId, timeZone);
  }

  newId(): string {
    return `habit-${this.nextId++}`;
  }
}

class FakeHabitsRepository implements HabitsRepository {
  constructor(
    private readonly store: FakeHabitStore,
    private readonly userId: string,
    private readonly timeZone: string,
  ) {}

  async add(habit: NewHabit): Promise<Habit> {
    if (habit.title.trim().length === 0) throw new Error('Could not add the habit: title is blank');
    // Same check as the database: 7 a week is every day, which is null.
    if (habit.timesPerWeek !== null && !(habit.timesPerWeek >= 1 && habit.timesPerWeek <= 6)) {
      throw new Error('Could not add the habit: times a week must be 1 to 6');
    }
    const stored: StoredHabit = {
      ...habit,
      id: this.store.newId(),
      ownerId: this.userId,
      createdAt: new Date(),
      archivedAt: null,
    };
    this.store.habits.push(stored);
    return toHabit(stored);
  }

  async listActive(): Promise<Habit[]> {
    return this.ownHabits()
      .filter((habit) => habit.archivedAt === null)
      .map(toHabit);
  }

  async listLogsSince(fromDay: LocalDate): Promise<HabitLog[]> {
    const ownIds = new Set(this.ownHabits().map((habit) => habit.id));
    return this.store.logs
      .filter((log) => ownIds.has(log.habitId) && log.day >= fromDay)
      .map((log) => ({ ...log }));
  }

  async setDoneOn(habitId: string, day: LocalDate, isDone: boolean): Promise<void> {
    if (!this.ownHabits().some((habit) => habit.id === habitId)) {
      throw new Error('Could not update the habit: not found');
    }
    const index = this.store.logs.findIndex((log) => log.habitId === habitId && log.day === day);
    if (!isDone) {
      if (index >= 0) this.store.logs.splice(index, 1);
      return;
    }
    if (day > localDate(new Date(), this.timeZone)) {
      throw new Error('Could not update the habit: that day has not started yet');
    }
    if (index < 0) this.store.logs.push({ habitId, day });
  }

  async update(habitId: string, changes: HabitChanges): Promise<Habit> {
    const habit = this.ownHabits().find((candidate) => candidate.id === habitId);
    if (!habit) throw new Error('Could not change the habit: not found');
    if (changes.title !== undefined && changes.title.trim().length === 0) {
      throw new Error('Could not change the habit: title is blank');
    }
    Object.assign(habit, changes);
    return toHabit(habit);
  }

  async archive(habitId: string): Promise<void> {
    const habit = this.ownHabits().find(
      (candidate) => candidate.id === habitId && candidate.archivedAt === null,
    );
    if (!habit) throw new Error('Could not archive the habit: not found');
    habit.archivedAt = new Date();
  }

  private ownHabits() {
    return this.store.habits.filter((habit) => habit.ownerId === this.userId);
  }
}

function toHabit({ ownerId: _ownerId, archivedAt: _archivedAt, ...habit }: StoredHabit): Habit {
  return { ...habit };
}
