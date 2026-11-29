// Which local notifications the phone should have waiting: each habit at its reminder time, and
// the evening check-in, over the next week. Plain logic, so the rules are tested without a phone;
// the app replaces the whole plan whenever habits, ticks or settings change.

import { type Habit, type HabitLog } from '@/habits/Habit';
import { habitsForDay, weeklyHabitsForDay } from '@/habits/todayHabits';
import { addDays, instantAt, localDate } from '@/time/localDate';

import { type NotificationSettings } from './NotificationSettings';

export type Reminder = {
  /** Stable for the same habit and day, so scheduling can tell reminders apart. */
  id: string;
  at: Date;
  title: string;
  body: string;
};

export type ReminderPlanInput = {
  now: Date;
  /** The owner's time zone: reminders follow their clock, not the phone's. */
  timeZone: string;
  settings: Pick<NotificationSettings, 'remindersOn' | 'checkInAt'>;
  habits: readonly Habit[];
  /** Ticks from this week's Monday on, so weekly habits know how far along they are. */
  logs: readonly HabitLog[];
};

const DAYS_AHEAD = 7;
// iOS keeps at most 64 waiting local notifications per app, and drops the rest.
const MAX_REMINDERS = 60;
const ENCOURAGEMENT = 'Just 5 minutes counts.';

/** The reminders still to come, earliest first. */
export function reminderPlan({ now, timeZone, settings, habits, logs }: ReminderPlanInput) {
  if (!settings.remindersOn) return [];
  const today = localDate(now, timeZone);
  const reminders: Reminder[] = [];
  for (let offset = 0; offset < DAYS_AHEAD; offset++) {
    const day = addDays(today, offset);
    const open = openHabitsOn(habits, logs, day);
    for (const habit of open) {
      reminders.push({
        id: `habit:${habit.id}:${day}`,
        at: instantAt(day, habit.remindAt, timeZone),
        title: `Time for “${habit.title}”`,
        body: ENCOURAGEMENT,
      });
    }
    if (open.length > 0) {
      reminders.push({
        id: `check-in:${day}`,
        at: instantAt(day, settings.checkInAt, timeZone),
        title: 'Evening check-in',
        body: `${open.length} ${open.length === 1 ? 'habit' : 'habits'} still open today. ${ENCOURAGEMENT}`,
      });
    }
  }
  return reminders
    .filter((reminder) => reminder.at > now)
    .sort((a, b) => a.at.getTime() - b.at.getTime())
    .slice(0, MAX_REMINDERS);
}

/** The habits on Today's lists for `day` that aren't ticked: daily ones, and weekly ones short of their target. */
function openHabitsOn(habits: readonly Habit[], logs: readonly HabitLog[], day: string): Habit[] {
  const daily = habitsForDay(habits, logs, day).habits;
  const weekly = weeklyHabitsForDay(habits, logs, day);
  return [...daily, ...weekly].filter((habit) => !habit.isDone);
}
