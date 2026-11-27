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
  /** How many times a week, 1 to 6; null for every day. Fixed once the habit is added. */
  timesPerWeek: number | null;
  createdAt: Date;
};

export type NewHabit = Omit<Habit, 'id' | 'createdAt'>;

/**
 * What an edit can change; fields left out stay as they are. How often a habit repeats can't
 * change: switching between daily and weekly would rewrite its past streak days.
 */
export type HabitChanges = Partial<Omit<NewHabit, 'timesPerWeek'>>;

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
  /**
   * Changes a habit's title, length, reminder or sharing. Fails, changing nothing, for a
   * blank title or a habit that doesn't exist or belongs to someone else.
   */
  update(habitId: string, changes: HabitChanges): Promise<Habit>;
  /**
   * Takes a habit off the list from now on, keeping its logs. It stops counting towards the
   * streak from today. Fails for a habit that is missing, someone else's or already archived.
   */
  archive(habitId: string): Promise<void>;
}
