import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme/useTheme';

import { AppText } from './AppText';

type Choice<T> = { label: string; value: T };

type Props<T> = {
  label: string;
  choices: readonly Choice<T>[];
  selected: T;
  onSelect: (value: T) => void;
};

/** A labelled row of pills where exactly one is chosen. */
export function ChoiceChips<T>({ label, choices, selected, onSelect }: Props<T>) {
  const palette = useTheme();
  return (
    <View>
      <AppText weight="semibold" size={14} style={styles.label}>
        {label}
      </AppText>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        accessibilityRole="radiogroup"
        accessibilityLabel={label}
        contentContainerStyle={styles.chips}
      >
        {choices.map((choice) => {
          const isSelected = choice.value === selected;
          return (
            <Pressable
              key={choice.label}
              accessibilityRole="radio"
              accessibilityLabel={choice.label}
              accessibilityState={{ selected: isSelected }}
              onPress={() => onSelect(choice.value)}
              style={[
                styles.chip,
                isSelected
                  ? { backgroundColor: palette.accent, borderColor: palette.accent }
                  : { backgroundColor: palette.soft, borderColor: palette.line },
              ]}
            >
              <AppText
                weight="semibold"
                size={14}
                style={isSelected ? { color: palette.onBrand } : undefined}
              >
                {choice.label}
              </AppText>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  label: { marginBottom: 6 },
  chips: { gap: 8 },
  chip: { borderWidth: 2, borderRadius: 99, paddingHorizontal: 14, paddingVertical: 8 },
});
