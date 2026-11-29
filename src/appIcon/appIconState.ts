// Which app icon to show: bright once the day's daily habits are done (or there are none),
// faded with a dot while any are open. Weekly habits never touch it, as they never touch the
// streak. Plain logic, so the rule is tested without a phone; switching the icon comes later.

import { type Habit, type HabitLog } from '@/habits/Habit';
import { habitsForDay } from '@/habits/todayHabits';
import { type LocalDate } from '@/time/localDate';

export type AppIconState = 'done' | 'open';

export function appIconState(
  habits: readonly Habit[],
  logs: readonly HabitLog[],
  today: LocalDate,
): AppIconState {
  const daily = habitsForDay(habits, logs, today);
  return daily.doneCount === daily.habits.length ? 'done' : 'open';
}
