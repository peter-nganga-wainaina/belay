import { lengthLabel, type Step } from '@/time/timeOfDay';

import { type TimeOfDay } from './Habit';

export const DEFAULT_REMINDER_TIME: TimeOfDay = '19:00';

/** "Other" opens a stepper for any length; it starts here if no chip was chosen. */
export const OTHER_LENGTH = 'other';
export const DEFAULT_OTHER_MINUTES = 30;

export type LengthChoice = number | null | typeof OTHER_LENGTH;

export const LENGTH_CHOICES: readonly { label: string; value: LengthChoice }[] = [
  { label: 'Any length', value: null },
  ...[10, 30, 60, 90].map((minutes) => ({ label: lengthLabel(minutes), value: minutes })),
  { label: 'Other', value: OTHER_LENGTH },
];

/** Which chip a saved length shows as, and where the Other stepper starts. */
export function lengthChoiceFor(minutes: number | null): {
  choice: LengthChoice;
  otherMinutes: number;
} {
  if (minutes === null) return { choice: null, otherMinutes: DEFAULT_OTHER_MINUTES };
  const hasChip = LENGTH_CHOICES.some((option) => option.value === minutes);
  return { choice: hasChip ? minutes : OTHER_LENGTH, otherMinutes: minutes };
}

/** Weekly habits: 1 to 6 times a week (7 would be every day). Where the stepper starts. */
export const MIN_TIMES_PER_WEEK = 1;
export const MAX_TIMES_PER_WEEK = 6;
export const DEFAULT_TIMES_PER_WEEK = 3;

/** One more or one fewer time a week, stopping at the ends rather than wrapping round. */
export function stepTimesPerWeek(times: number, step: Step): number {
  return Math.min(MAX_TIMES_PER_WEEK, Math.max(MIN_TIMES_PER_WEEK, times + step));
}

/** "4 times a week". */
export function timesPerWeekLabel(times: number): string {
  return `${times} ${times === 1 ? 'time' : 'times'} a week`;
}
