import { addDays, type LocalDate, parseLocalDate } from '@/time/localDate';

import { type CoveredBy, type DayState, type StreakDay, type StreakSummary } from './Streak';

export type Flame = 'lit' | 'frozen' | 'off';
export type StripDay = { day: LocalDate; label: string; flame: Flame; description: string };

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

// A rest day or a freeze kept the streak alive without adding to it, so its flame is frozen.
const FLAMES: Record<DayState, Flame> = {
  done: 'lit',
  rest: 'frozen',
  missed: 'off',
  none: 'off',
  open: 'off',
};

const DESCRIPTIONS: Record<DayState, string> = {
  done: 'all habits done',
  rest: 'covered by a rest day',
  missed: 'not all habits done',
  none: 'no habits yet',
  open: 'not done yet',
};

const weekday = (day: LocalDate) => WEEKDAYS[new Date(parseLocalDate(day)).getUTCDay()]!;

/** The seven days of a streak summary, oldest first, as the flame strip shows them. */
export function flameStrip(days: StreakDay[]): StripDay[] {
  return days.map(({ day, state, coveredBy }, index) => {
    const label = index === days.length - 1 ? 'Today' : weekday(day);
    const description =
      state === 'rest' && coveredBy === 'freeze' ? 'covered by a freeze' : DESCRIPTIONS[state];
    return { day, label, flame: FLAMES[state], description: `${label}: ${description}` };
  });
}

const FULL_WEEKDAYS: Record<string, string> = {
  Sun: 'Sunday',
  Mon: 'Monday',
  Tue: 'Tuesday',
  Wed: 'Wednesday',
  Thu: 'Thursday',
  Fri: 'Friday',
  Sat: 'Saturday',
};

export type SafeStreakNote = { day: LocalDate; message: string };

/**
 * Today's one-off note that a rest day or freeze saved the streak: about the latest covered day
 * after `acknowledged`, or null when there's none, or no streak left to have saved.
 */
export function safeStreakNote(
  summary: StreakSummary,
  acknowledged: LocalDate | null,
): SafeStreakNote | null {
  if (summary.streak === 0) return null;
  const today = summary.days.at(-1)?.day;
  const covered = summary.days.filter(
    (each) =>
      each.state === 'rest' && each.day !== today && (!acknowledged || each.day > acknowledged),
  );
  const latest = covered.at(-1);
  if (!latest || !today) return null;
  const when = latest.day === addDays(today, -1) ? 'Yesterday' : FULL_WEEKDAYS[weekday(latest.day)];
  const by: CoveredBy = latest.coveredBy ?? 'restDay';
  const what = by === 'freeze' ? 'a freeze' : 'a rest day';
  const days = `${summary.streak} day${summary.streak === 1 ? '' : 's'}`;
  return {
    day: latest.day,
    message: `${when} was covered by ${what}, so you're still on ${days}.`,
  };
}

/** How the streak works, with this week's rest days left. Kind words only: no guilt. */
export function restDaysNote(restDaysLeft: number): string {
  const left =
    restDaysLeft === 0
      ? 'no rest days'
      : `${restDaysLeft} rest day${restDaysLeft === 1 ? '' : 's'}`;
  return `Finish all your daily habits to keep it going. You have ${left} left this week: a missed day uses one instead of breaking your streak.`;
}
