import { type LocalDate, weekStart } from '@/time/localDate';
import { lengthLabel, type TimeOfDay } from '@/time/timeOfDay';

import { type Habit, type HabitLog } from './Habit';

export type HabitForDay = Habit & { isDone: boolean };

export type WeeklyHabitForDay = HabitForDay & { timesPerWeek: number; doneThisWeek: number };

/** The Every day list for one day: daily habits by reminder time, each marked done or not. */
export function habitsForDay(habits: readonly Habit[], logs: readonly HabitLog[], day: LocalDate) {
  const doneIds = doneOn(logs, day);
  const ordered = byReminderTime(habits.filter((habit) => habit.timesPerWeek === null)).map(
    (habit) => ({ ...habit, isDone: doneIds.has(habit.id) }),
  );
  return { habits: ordered, doneCount: ordered.filter((habit) => habit.isDone).length };
}

/**
 * The This week list for one day: weekly habits still short of their target this week
 * (Monday to Sunday), by reminder time. One that reached its target today stays, so it can
 * be unticked. `logs` must reach back to the Monday.
 */
export function weeklyHabitsForDay(
  habits: readonly Habit[],
  logs: readonly HabitLog[],
  day: LocalDate,
): WeeklyHabitForDay[] {
  const monday = weekStart(day);
  const doneToday = doneOn(logs, day);
  return byReminderTime(habits).flatMap((habit) => {
    if (habit.timesPerWeek === null) return [];
    const doneThisWeek = logs.filter(
      (log) => log.habitId === habit.id && log.day >= monday && log.day <= day,
    ).length;
    const isDone = doneToday.has(habit.id);
    if (doneThisWeek >= habit.timesPerWeek && !isDone) return [];
    return [{ ...habit, timesPerWeek: habit.timesPerWeek, doneThisWeek, isDone }];
  });
}

function doneOn(logs: readonly HabitLog[], day: LocalDate): Set<string> {
  return new Set(logs.filter((log) => log.day === day).map((log) => log.habitId));
}

function byReminderTime(habits: readonly Habit[]): Habit[] {
  return [...habits].sort(
    (a, b) => a.remindAt.localeCompare(b.remindAt) || a.createdAt.getTime() - b.createdAt.getTime(),
  );
}

/** "07:30": 24-hour time, as the owner chose. */
export function timeLabel(time: TimeOfDay): string {
  return time.slice(0, 5);
}

/** "07:30 · 20 min": the line under a habit's title. */
export function habitMeta(habit: Pick<Habit, 'remindAt' | 'minutes'>): string {
  const time = timeLabel(habit.remindAt);
  return habit.minutes ? `${time} · ${lengthLabel(habit.minutes)}` : time;
}

/** "18:00 · 1 hr · 2 of 4 this week": the line under a weekly habit's title. */
export function weeklyMeta(
  habit: Pick<WeeklyHabitForDay, 'remindAt' | 'minutes' | 'timesPerWeek' | 'doneThisWeek'>,
): string {
  return `${habitMeta(habit)} · ${habit.doneThisWeek} of ${habit.timesPerWeek} this week`;
}
