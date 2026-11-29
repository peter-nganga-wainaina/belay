import { LENGTH_CHOICES, type LengthChoice, OTHER_LENGTH } from '@/habits/habitChoices';
import { type QuietHours } from '@/notifications/NotificationSettings';
import { isInQuietHours, quietHoursLabel } from '@/notifications/quietHours';
import { stepLength, stepTime, type Step, type TimeOfDay, type TimePart } from '@/time/timeOfDay';

import { AppText } from './AppText';
import { ChoiceChips } from './ChoiceChips';
import { Stepper } from './Stepper';
import { ToggleRow } from './ToggleRow';

export type HabitFieldValues = {
  remindAt: TimeOfDay;
  lengthChoice: LengthChoice;
  /** Used when lengthChoice is Other. */
  otherMinutes: number;
  /** The user said yes to a reminder inside their quiet hours; moving the time undoes it. */
  remindInQuietHours: boolean;
};

type Props = {
  values: HabitFieldValues;
  onChange: (update: (values: HabitFieldValues) => HabitFieldValues) => void;
  /** The user's quiet hours while reminders are on, so a reminder inside them is confirmed. */
  quietHours: QuietHours | undefined;
};

/** "Remind me at" and "How long?", shared by adding and editing a habit. */
export function HabitFields({ values, onChange, quietHours }: Props) {
  const { remindAt, lengthChoice, otherMinutes } = values;
  const stepReminder = (part: TimePart, step: Step) =>
    onChange((v) => ({
      ...v,
      remindAt: stepTime(v.remindAt, part, step),
      remindInQuietHours: false,
    }));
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
            onStep: (step) => stepReminder('hour', step),
          },
          {
            name: 'Reminder minutes',
            text: remindAt.slice(3, 5),
            onStep: (step) => stepReminder('minute', step),
          },
        ]}
      />
      {quietHours && isInQuietHours(remindAt, quietHours) ? (
        <>
          <AppText muted size={14}>
            {`${remindAt} is in your quiet hours (${quietHoursLabel(quietHours)}).`}
          </AppText>
          <ToggleRow
            label="Remind me anyway"
            value={values.remindInQuietHours}
            onChange={(remindInQuietHours) => onChange((v) => ({ ...v, remindInQuietHours }))}
          />
        </>
      ) : null}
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

/** Whether the reminder can be saved: outside quiet hours, or confirmed inside them. */
export function isReminderConfirmed(
  { remindAt, remindInQuietHours }: HabitFieldValues,
  quietHours: QuietHours | undefined,
): boolean {
  return !quietHours || !isInQuietHours(remindAt, quietHours) || remindInQuietHours;
}

/** The length a habit is saved with. */
export function minutesFrom({ lengthChoice, otherMinutes }: HabitFieldValues): number | null {
  return lengthChoice === OTHER_LENGTH ? otherMinutes : lengthChoice;
}
