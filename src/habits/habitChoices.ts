import { lengthLabel } from '@/time/timeOfDay';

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
