import { StyleSheet, View } from 'react-native';

import { AppText } from './AppText';

/** "To do · 3 left": a section title with a muted note on the right. */
export function SectionHeader({ title, note }: { title: string; note?: string }) {
  return (
    <View style={styles.row}>
      <AppText accessibilityRole="header" weight="bold" size={17}>
        {title}
      </AppText>
      {note ? (
        <AppText muted size={13}>
          {note}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: 6,
  },
});
