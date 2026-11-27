import { DEFAULT_TIMES_PER_WEEK, stepTimesPerWeek, timesPerWeekLabel } from '@/habits/habitChoices';

import { AppText } from './AppText';
import { ChoiceChips } from './ChoiceChips';
import { Stepper } from './Stepper';

export type HowOften = { isWeekly: boolean; times: number };

export const EVERY_DAY: HowOften = { isWeekly: false, times: DEFAULT_TIMES_PER_WEEK };

const CHOICES = [
  { label: 'Every day', value: false },
  { label: 'Some days a week', value: true },
] as const;

type Props = {
  value: HowOften;
  onChange: (update: (value: HowOften) => HowOften) => void;
};

/** "How often?" for a new habit: every day, or a number of times a week. */
export function HowOftenField({ value, onChange }: Props) {
  return (
    <>
      <ChoiceChips
        label="How often?"
        choices={CHOICES}
        selected={value.isWeekly}
        onSelect={(isWeekly) => onChange((v) => ({ ...v, isWeekly }))}
      />
      {/* Said up front: switching later would rewrite which past days counted for the streak. */}
      <AppText muted size={13}>
        You can’t change how often later. To change it, delete the habit and add it again.
      </AppText>
      {value.isWeekly ? (
        <Stepper
          label="Times a week"
          separator=""
          upWord="More"
          downWord="Fewer"
          parts={[
            {
              name: 'Times a week',
              text: timesPerWeekLabel(value.times),
              onStep: (step) => onChange((v) => ({ ...v, times: stepTimesPerWeek(v.times, step) })),
            },
          ]}
        />
      ) : null}
    </>
  );
}

/** What a habit is saved with: null for every day. */
export function timesPerWeekFrom({ isWeekly, times }: HowOften): number | null {
  return isWeekly ? times : null;
}
