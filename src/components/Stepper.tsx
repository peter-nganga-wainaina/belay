import { Pressable, StyleSheet, View } from 'react-native';

import { type Step } from '@/time/timeOfDay';
import { useTheme } from '@/theme/useTheme';

import { AppText } from './AppText';
import { Icon } from './Icon';

export type StepperPart = {
  /** Names the part for screen readers, as in "Reminder hour". */
  name: string;
  text: string;
  onStep: (step: Step) => void;
};

type Props = {
  label: string;
  parts: readonly StepperPart[];
  separator: string;
  /** Words for the buttons, as in "Later reminder hour" and "Earlier reminder hour". */
  upWord: string;
  downWord: string;
};

/** Big numbers with an arrow above and below each, as in "19 : 30". */
export function Stepper({ label, parts, separator, upWord, downWord }: Props) {
  const palette = useTheme();
  const arrow = (part: StepperPart, step: Step) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${step === 1 ? upWord : downWord} ${part.name.toLowerCase()}`}
      hitSlop={8}
      onPress={() => part.onStep(step)}
      style={styles.arrow}
    >
      <Icon name={step === 1 ? 'chevronUp' : 'chevronDown'} color={palette.accent} size={22} />
    </Pressable>
  );
  return (
    <View>
      <AppText weight="semibold" size={14} style={styles.label}>
        {label}
      </AppText>
      <View style={styles.row}>
        {parts.map((part, index) => (
          <View key={part.name} style={styles.row}>
            {index > 0 ? (
              <AppText weight="bold" size={26}>
                {separator}
              </AppText>
            ) : null}
            <View style={styles.part}>
              {arrow(part, 1)}
              <AppText
                accessibilityLabel={part.name}
                weight="bold"
                size={26}
                style={[styles.value, { backgroundColor: palette.soft }]}
              >
                {part.text}
              </AppText>
              {arrow(part, -1)}
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  label: { marginBottom: 8 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  part: { alignItems: 'center', gap: 2 },
  arrow: { minWidth: 44, minHeight: 32, alignItems: 'center', justifyContent: 'center' },
  value: {
    minWidth: 64,
    textAlign: 'center',
    borderRadius: 10,
    paddingVertical: 4,
    paddingHorizontal: 12,
    overflow: 'hidden',
  },
});
