import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme/useTheme';

/** A goal's progress as one bar per camp, filled for the done ones. */
export function StepSegments({ doneCount, total }: { doneCount: number; total: number }) {
  const palette = useTheme();
  return (
    <View accessible accessibilityLabel={`${doneCount} of ${total} camps done`} style={styles.row}>
      {Array.from({ length: total }, (_, index) => (
        <View
          key={index}
          style={[
            styles.segment,
            { backgroundColor: index < doneCount ? palette.cocoa : palette.off },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 4, marginVertical: 12 },
  segment: { flex: 1, height: 8, borderRadius: 9 },
});
