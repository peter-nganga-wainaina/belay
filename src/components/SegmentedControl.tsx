import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme/useTheme';

import { AppText } from './AppText';

type Segment<T extends string> = { label: string; value: T };

type Props<T extends string> = {
  segments: readonly Segment<T>[];
  selected: T;
  onSelect: (value: T) => void;
};

/** The prototype's pill bar for switching between views, like To do / Habit. */
export function SegmentedControl<T extends string>({ segments, selected, onSelect }: Props<T>) {
  const palette = useTheme();
  return (
    <View accessibilityRole="tablist" style={[styles.bar, { backgroundColor: palette.soft }]}>
      {segments.map((segment) => {
        const isSelected = segment.value === selected;
        return (
          <Pressable
            key={segment.value}
            accessibilityRole="tab"
            accessibilityLabel={segment.label}
            accessibilityState={{ selected: isSelected }}
            onPress={() => onSelect(segment.value)}
            style={[styles.segment, isSelected && { backgroundColor: palette.ground }]}
          >
            <AppText
              weight="semibold"
              size={14}
              style={{ color: isSelected ? palette.ink : palette.muted }}
            >
              {segment.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', borderRadius: 14, padding: 4, gap: 4 },
  segment: {
    flex: 1,
    minHeight: 42,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
