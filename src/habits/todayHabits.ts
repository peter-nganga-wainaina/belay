import { type LocalDate } from '@/time/localDate';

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

/** "7:30 am", in the prototype's style. */
export function timeLabel(time: TimeOfDay): string {
  const [hours, minutes] = time.split(':').map(Number);
  const hour12 = ((hours + 11) % 12) + 1;
  return `${hour12}:${String(minutes).padStart(2, '0')} ${hours < 12 ? 'am' : 'pm'}`;
}

/** "7:30 am · 20 min": the line under a habit's title. */
export function habitMeta(habit: Pick<Habit, 'remindAt' | 'minutes'>): string {
  const time = timeLabel(habit.remindAt);
  return habit.minutes ? `${time} · ${habit.minutes} min` : time;
}
