// What goes in the phone's "New event" form for a habit, a to-do or a camp. Plain logic, so the
// times are tested without a phone; all of them follow the owner's time zone.

import { type Habit } from '@/habits/Habit';
import { addDays, instantAt, type LocalDate, localDate } from '@/time/localDate';

export type CalendarEvent = {
  title: string;
  start: Date;
  end: Date;
  /** The owner's time zone, so the event stays at their local time. */
  timeZone: string;
  notes: string;
  repeatsDaily: boolean;
};

export type EventClock = { now: Date; timeZone: string };

// The prototype's times: a to-do at noon, a camp in the evening with a little longer.
const DEFAULT_MINUTES = 30;
const TASK_TIME = '12:00';
const CAMP_TIME = '18:00';
const CAMP_MINUTES = 45;
const NOTE = 'Added from Belay';
const MINUTE_MS = 60_000;

type Slot = { start: Date; minutes: number };

function event(title: string, { start, minutes }: Slot, timeZone: string, extra = {}) {
  return {
    title,
    start,
    end: new Date(start.getTime() + minutes * MINUTE_MS),
    timeZone,
    notes: NOTE,
    repeatsDaily: false,
    ...extra,
  } satisfies CalendarEvent;
}

/** `time` on `day` (today if `day` has passed), or the day after once that moment has gone. */
function nextAt(time: string, clock: EventClock, day?: LocalDate): Date {
  const today = localDate(clock.now, clock.timeZone);
  const first = day && day > today ? day : today;
  const wanted = instantAt(first, time, clock.timeZone);
  return wanted > clock.now ? wanted : instantAt(addDays(first, 1), time, clock.timeZone);
}

/** A daily habit repeats each day at its reminder time; one for some days a week doesn't. */
export function habitEvent(
  habit: Pick<Habit, 'title' | 'minutes' | 'remindAt' | 'timesPerWeek'>,
  clock: EventClock,
): CalendarEvent {
  const start = nextAt(habit.remindAt, clock);
  return event(habit.title, { start, minutes: habit.minutes ?? DEFAULT_MINUTES }, clock.timeZone, {
    repeatsDaily: habit.timesPerWeek === null,
  });
}

/** A to-do at noon on its due date, or the next noon when there's none or it has passed. */
export function taskEvent(
  task: { title: string; dueDate: LocalDate | null },
  clock: EventClock,
): CalendarEvent {
  const start = nextAt(TASK_TIME, clock, task.dueDate ?? undefined);
  return event(task.title, { start, minutes: DEFAULT_MINUTES }, clock.timeZone);
}

/** Time blocked for a camp: the next 6pm. */
export function campEvent(
  step: { title: string },
  goal: { title: string },
  clock: EventClock,
): CalendarEvent {
  return event(
    step.title,
    { start: nextAt(CAMP_TIME, clock), minutes: CAMP_MINUTES },
    clock.timeZone,
    { notes: `A camp on “${goal.title}”. ${NOTE}` },
  );
}
