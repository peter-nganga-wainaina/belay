import { type LocalDate } from '@/time/localDate';
import { lengthLabel } from '@/time/timeOfDay';

import { type Habit, type HabitLog, type TimeOfDay } from './Habit';

export type HabitForDay = Habit & { isDone: boolean };

/** The Every day list for one day: habits by reminder time, each marked done or not. */
export function habitsForDay(habits: readonly Habit[], logs: readonly HabitLog[], day: LocalDate) {
  const doneIds = new Set(logs.filter((log) => log.day === day).map((log) => log.habitId));
  const ordered = [...habits]
    .sort(
      (a, b) =>
        a.remindAt.localeCompare(b.remindAt) || a.createdAt.getTime() - b.createdAt.getTime(),
    )
    .map((habit) => ({ ...habit, isDone: doneIds.has(habit.id) }));
  return { habits: ordered, doneCount: ordered.filter((habit) => habit.isDone).length };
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
