// What goes in the phone's "New event" form for a habit, a to-do or a camp. Plain logic, so the
// times are tested without a phone; all of them follow the owner's time zone.

import { type Habit } from '@/habits/Habit';
import { addDays, instantAt, type LocalDate, localDate, localTime } from '@/time/localDate';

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

const DEFAULT_MINUTES = 30;
const TASK_TIME = '09:00';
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

/** The first :00 or :30 on the owner's clock strictly after now. */
function nextHalfHour({ now, timeZone }: EventClock): Date {
  const [hours, minutes] = localTime(now, timeZone).split(':').map(Number);
  const next = (Math.floor((hours * 60 + minutes) / 30) + 1) * 30;
  const pad = (n: number) => String(n).padStart(2, '0');
  // Past 23:30 this is '24:00', which instantAt reads as midnight starting tomorrow.
  return instantAt(
    localDate(now, timeZone),
    `${pad(Math.floor(next / 60))}:${pad(next % 60)}`,
    timeZone,
  );
}

/** `time` on `day`, or the next half hour if that has already passed. */
function atOrNext(day: LocalDate, time: string, clock: EventClock): Date {
  const wanted = instantAt(day, time, clock.timeZone);
  return wanted > clock.now ? wanted : nextHalfHour(clock);
}

/** A daily habit repeats each day at its reminder time; one for some days a week doesn't. */
export function habitEvent(
  habit: Pick<Habit, 'title' | 'minutes' | 'remindAt' | 'timesPerWeek'>,
  clock: EventClock,
): CalendarEvent {
  const today = localDate(clock.now, clock.timeZone);
  const todayAt = instantAt(today, habit.remindAt, clock.timeZone);
  const start =
    todayAt > clock.now ? todayAt : instantAt(addDays(today, 1), habit.remindAt, clock.timeZone);
  return event(habit.title, { start, minutes: habit.minutes ?? DEFAULT_MINUTES }, clock.timeZone, {
    repeatsDaily: habit.timesPerWeek === null,
  });
}

/** A to-do at 9am on its due date, or the next half hour when there's none or it has passed. */
export function taskEvent(
  task: { title: string; dueDate: LocalDate | null },
  clock: EventClock,
): CalendarEvent {
  // An overdue date has passed too, so it lands on the next half hour as well.
  const start = task.dueDate ? atOrNext(task.dueDate, TASK_TIME, clock) : nextHalfHour(clock);
  return event(task.title, { start, minutes: DEFAULT_MINUTES }, clock.timeZone);
}

/** Time blocked for a camp: the next half hour. */
export function campEvent(
  step: { title: string },
  goal: { title: string },
  clock: EventClock,
): CalendarEvent {
  return event(
    step.title,
    { start: nextHalfHour(clock), minutes: DEFAULT_MINUTES },
    clock.timeZone,
    {
      notes: `A camp on “${goal.title}”. ${NOTE}`,
    },
  );
}
