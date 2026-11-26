import { type ComponentRef, useRef } from 'react';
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
  const scrollView = useRef<ComponentRef<typeof ScrollView>>(null);
  const hasScrolledToSelection = useRef(false);
  return (
    <View>
      <AppText weight="semibold" size={14} style={styles.label}>
        {label}
      </AppText>
      <ScrollView
        ref={scrollView}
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
              accessibilityState={{ checked: isSelected, selected: isSelected }}
              onPress={() => onSelect(choice.value)}
              // A preselected chip can sit beyond the edge (7:00 pm in a row starting at
              // 6:00 am), so bring it into view once, when the row first lays out.
              onLayout={(event) => {
                if (!isSelected || hasScrolledToSelection.current) return;
                hasScrolledToSelection.current = true;
                scrollView.current?.scrollTo({ x: event.nativeEvent.layout.x, animated: false });
              }}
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
