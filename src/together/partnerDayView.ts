// What the Together tab's partner section lists, with Today's own rules, in the partner's day.

import { habitsForDay, weeklyHabitsForDay } from '@/habits/todayHabits';
import { tasksForToday } from '@/tasks/todayTasks';
import { localDate } from '@/time/localDate';

import { type PartnerDay } from './PartnerDay';

const dayFormat = (timeZone: string) =>
  new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone });
const timeFormat = (timeZone: string) =>
  new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone });

/**
 * The partner's lists for the day `now` falls on where they are. `myTimeZone` decides whether
 * their day is worth naming: when it's already tomorrow (or still yesterday) for them.
 */
export function partnerDayView(day: PartnerDay, now: Date, myTimeZone: string) {
  const today = localDate(now, day.timeZone);
  const everyDay = habitsForDay(day.habits, day.logs, today);
  const thisWeek = weeklyHabitsForDay(day.habits, day.logs, today);
  const todo = tasksForToday(day.tasks, now, day.timeZone);
  return {
    today,
    /** "Mon, Dec 7 · 07:49 for Sam": the partner's own date and time. */
    clock: `${dayFormat(day.timeZone).format(now)} · ${timeFormat(day.timeZone).format(now)}`,
    isOtherDay: today !== localDate(now, myTimeZone),
    everyDay,
    thisWeek,
    todo,
    isEmpty: everyDay.habits.length + thisWeek.length + todo.open.length + todo.done.length === 0,
  };
}
