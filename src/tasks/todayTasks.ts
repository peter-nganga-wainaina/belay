import { daysBetween, addDays, localDate, parseLocalDate } from '@/time/localDate';

import { type LocalDate, type Task } from './Task';

// Labels are English for now; the formatters are pinned to en-US in UTC so a date string
// always names the same weekday, whatever the device's locale or zone.
const weekdayFormat = new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: 'UTC' });
const monthDayFormat = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
});
const weekday = (date: LocalDate) => weekdayFormat.format(parseLocalDate(date));
export const monthDay = (date: LocalDate) => monthDayFormat.format(parseLocalDate(date));

const byDueThenAdded = (a: Task, b: Task) => {
  if (a.dueDate !== b.dueDate) {
    if (a.dueDate === null) return 1;
    if (b.dueDate === null) return -1;
    return a.dueDate < b.dueDate ? -1 : 1;
  }
  return a.createdAt.getTime() - b.createdAt.getTime();
};

/**
 * Splits tasks into what Today shows: open ones in the order to tackle them, and the ones
 * checked off earlier today in the owner's time zone.
 */
export function tasksForToday(tasks: readonly Task[], now: Date, timeZone: string) {
  const today = localDate(now, timeZone);
  return {
    open: tasks.filter((task) => task.doneAt === null).sort(byDueThenAdded),
    done: tasks
      .filter((task) => task.doneAt !== null && localDate(task.doneAt, timeZone) === today)
      .sort((a, b) => a.doneAt!.getTime() - b.doneAt!.getTime()),
  };
}

/** "Due today", "Due Fri", "Was due Mar 1"... or null when there's no due date. */
export function dueLabel(dueDate: LocalDate | null, today: LocalDate): string | null {
  if (dueDate === null) return null;
  const days = daysBetween(today, dueDate);
  if (days === 0) return 'Due today';
  if (days === 1) return 'Due tomorrow';
  if (days > 1 && days < 7) return `Due ${weekday(dueDate)}`;
  if (days === -1) return 'Was due yesterday';
  return days < 0 ? `Was due ${monthDay(dueDate)}` : `Due ${monthDay(dueDate)}`;
}

export type DueDateOption = { label: string; value: LocalDate | null };

/**
 * The quick due dates above "Pick a date": none, today, tomorrow, the coming Saturday and
 * the coming Monday. A chip is left out when an earlier one already means that day or the
 * weekend has started.
 */
export function dueDateOptions(today: LocalDate): DueDateOption[] {
  const dayOfWeek = new Date(parseLocalDate(today)).getUTCDay(); // 0 is Sunday
  const daysToSaturday = (6 - dayOfWeek + 7) % 7;
  const daysToMonday = (1 - dayOfWeek + 7) % 7 || 7;
  return [
    { label: 'No date', value: null },
    { label: 'Today', value: today },
    { label: 'Tomorrow', value: addDays(today, 1) },
    ...(daysToSaturday >= 2 && dayOfWeek !== 0
      ? [{ label: 'This weekend', value: addDays(today, daysToSaturday) }]
      : []),
    ...(daysToMonday >= 2 ? [{ label: 'Next week', value: addDays(today, daysToMonday) }] : []),
  ];
}
