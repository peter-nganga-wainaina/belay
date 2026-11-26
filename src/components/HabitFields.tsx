import { type TimeOfDay } from '@/habits/Habit';
import { LENGTH_CHOICES, type LengthChoice, OTHER_LENGTH } from '@/habits/habitChoices';
import { stepLength, stepTime } from '@/time/timeOfDay';

import { ChoiceChips } from './ChoiceChips';
import { Stepper } from './Stepper';

export type HabitFieldValues = {
  remindAt: TimeOfDay;
  lengthChoice: LengthChoice;
  /** Used when lengthChoice is Other. */
  otherMinutes: number;
};

type Props = {
  values: HabitFieldValues;
  onChange: (update: (values: HabitFieldValues) => HabitFieldValues) => void;
};

/** "Remind me at" and "How long?", shared by adding and editing a habit. */
export function HabitFields({ values, onChange }: Props) {
  const { remindAt, lengthChoice, otherMinutes } = values;
  return (
    <>
      <Stepper
        label="Remind me at"
        separator=":"
        upWord="Later"
        downWord="Earlier"
        parts={[
          {
            name: 'Reminder hour',
            text: remindAt.slice(0, 2),
            onStep: (step) =>
              onChange((v) => ({ ...v, remindAt: stepTime(v.remindAt, 'hour', step) })),
          },
          {
            name: 'Reminder minutes',
            text: remindAt.slice(3, 5),
            onStep: (step) =>
              onChange((v) => ({ ...v, remindAt: stepTime(v.remindAt, 'minute', step) })),
          },
        ]}
      />
      <ChoiceChips
        label="How long?"
        choices={LENGTH_CHOICES}
        selected={lengthChoice}
        onSelect={(choice) =>
          onChange((v) => ({
            ...v,
            lengthChoice: choice,
            // Other starts from the chip that was chosen, so it feels like a fine-tune.
            otherMinutes:
              choice === OTHER_LENGTH && typeof v.lengthChoice === 'number'
                ? v.lengthChoice
                : v.otherMinutes,
          }))
        }
      />
      {lengthChoice === OTHER_LENGTH ? (
        <Stepper
          label="Other length"
          separator=""
          upWord="Longer"
          downWord="Shorter"
          parts={[
            {
              name: 'Length hours',
              text: `${Math.floor(otherMinutes / 60)} hr`,
              onStep: (step) =>
                onChange((v) => ({ ...v, otherMinutes: stepLength(v.otherMinutes, 'hour', step) })),
            },
            {
              name: 'Length minutes',
              text: `${otherMinutes % 60} min`,
              onStep: (step) =>
                onChange((v) => ({
                  ...v,
                  otherMinutes: stepLength(v.otherMinutes, 'minute', step),
                })),
            },
          ]}
        />
      ) : null}
    </>
  );
}

/** The length a habit is saved with. */
export function minutesFrom({ lengthChoice, otherMinutes }: HabitFieldValues): number | null {
  return lengthChoice === OTHER_LENGTH ? otherMinutes : lengthChoice;
}
