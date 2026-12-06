import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme/useTheme';

import { AppText } from './AppText';
import { Icon } from './Icon';

type Props = { title: string; meta?: string | null; isDone: boolean };

/** Someone else's habit or to-do: like a CheckRow, but only to look at. */
export function ReadOnlyRow({ title, meta, isDone }: Props) {
  const palette = useTheme();
  const spoken = [title, meta, isDone ? 'done' : 'not done yet'].filter(Boolean).join(', ');
  return (
    <View
      accessible
      accessibilityLabel={spoken}
      style={[styles.row, { borderBottomColor: palette.line }]}
    >
      <View
        style={[
          styles.mark,
          isDone
            ? { backgroundColor: palette.accent, borderColor: palette.accent }
            : { borderColor: palette.off },
        ]}
      >
        {isDone ? <Icon name="check" color={palette.onBrand} size={14} /> : null}
      </View>
      <View style={styles.text}>
        <AppText
          weight="medium"
          size={15}
          style={isDone ? [styles.doneTitle, { color: palette.muted }] : undefined}
        >
          {title}
        </AppText>
        {meta ? (
          <AppText muted size={12}>
            {meta}
          </AppText>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  mark: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { flex: 1 },
  doneTitle: { textDecorationLine: 'line-through' },
});
