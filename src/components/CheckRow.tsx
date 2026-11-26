import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme/useTheme';

import { AppText } from './AppText';
import { Icon } from './Icon';

type Props = {
  title: string;
  meta?: string | null;
  isDone: boolean;
  isPrivate: boolean;
  onToggle: () => void;
};

/** A to-do, habit or step: check circle, title, meta line and a lock when private. */
export function CheckRow({ title, meta, isDone, isPrivate, onToggle }: Props) {
  const palette = useTheme();
  return (
    <View style={[styles.row, { borderBottomColor: palette.line }]}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityLabel={title}
        accessibilityState={{ checked: isDone }}
        hitSlop={8}
        onPress={onToggle}
        style={[
          styles.check,
          isDone
            ? { backgroundColor: palette.accent, borderColor: palette.accent }
            : { borderColor: palette.off },
        ]}
      >
        {isDone ? <Icon name="check" color={palette.onBrand} size={18} /> : null}
      </Pressable>
      <View style={styles.text}>
        <AppText
          weight="medium"
          style={isDone ? [styles.doneTitle, { color: palette.muted }] : undefined}
        >
          {title}
        </AppText>
        {meta ? (
          <AppText muted size={13}>
            {meta}
          </AppText>
        ) : null}
      </View>
      {isPrivate ? (
        <View accessible accessibilityLabel="Only you can see this">
          <Icon name="lock" color={palette.muted} size={16} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 2,
    borderBottomWidth: 1,
  },
  check: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { flex: 1 },
  doneTitle: { textDecorationLine: 'line-through' },
});
