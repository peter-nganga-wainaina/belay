import { type LocalDate, parseLocalDate } from '@/time/localDate';

import { type DayState, type StreakDay } from './Streak';

export type Flame = 'lit' | 'soft' | 'off';
export type StripDay = { day: LocalDate; label: string; flame: Flame; description: string };

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

// A rest day kept the streak alive without adding to it, so its flame is only half lit.
const FLAMES: Record<DayState, Flame> = {
  done: 'lit',
  rest: 'soft',
  missed: 'off',
  none: 'off',
  open: 'off',
};

const DESCRIPTIONS: Record<DayState, string> = {
  done: 'all habits done',
  rest: 'rest day',
  missed: 'not all habits done',
  none: 'no habits yet',
  open: 'not done yet',
};

/** The seven days of a streak summary, oldest first, as the flame strip shows them. */
export function flameStrip(days: StreakDay[]): StripDay[] {
  return days.map(({ day, state }, index) => {
    const label =
      index === days.length - 1 ? 'Today' : WEEKDAYS[new Date(parseLocalDate(day)).getUTCDay()];
    return { day, label, flame: FLAMES[state], description: `${label}: ${DESCRIPTIONS[state]}` };
  });
}

/** How the streak works, with this week's rest days left. Kind words only: no guilt. */
export function restDaysNote(restDaysLeft: number): string {
  const left =
    restDaysLeft === 0
      ? 'no rest days'
      : `${restDaysLeft} rest day${restDaysLeft === 1 ? '' : 's'}`;
  return `Finish all your daily habits to keep it going. You have ${left} left this week: a missed day uses one instead of breaking your streak.`;
}
