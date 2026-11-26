// The app's view of daily habits. Screens depend on HabitsRepository, never on Supabase.

import { type LocalDate } from '@/time/localDate';

/** A local time of day, 'HH:MM' (24-hour), in the owner's time zone. */
export type TimeOfDay = string;

export type Habit = {
  id: string;
  title: string;
  minutes: number | null;
  remindAt: TimeOfDay;
  shared: boolean;
  createdAt: Date;
};

export type NewHabit = Omit<Habit, 'id' | 'createdAt'>;

/** One habit done on one day, in its owner's time zone. */
export type HabitLog = { habitId: string; day: LocalDate };

export interface HabitsRepository {
  /** Adds a habit owned by the signed-in user. Fails if the title is blank. */
  add(habit: NewHabit): Promise<Habit>;
  /** The signed-in user's habits that aren't archived. */
  listActive(): Promise<Habit[]>;
  /** Logs for the signed-in user's habits on `fromDay` or later. */
  listLogsSince(fromDay: LocalDate): Promise<HabitLog[]>;
  /**
   * Marks a habit done or not done on a day. Marking done twice keeps one log. Fails,
   * changing nothing, for someone else's habit or a day that hasn't started yet in the
   * owner's time zone.
   */
  setDoneOn(habitId: string, day: LocalDate, isDone: boolean): Promise<void>;
}
