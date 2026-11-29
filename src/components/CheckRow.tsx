import { Pressable, StyleSheet, View } from 'react-native';

import { pointOf, type ScreenPoint } from '@/celebrations/Celebration';
import { useTheme } from '@/theme/useTheme';

import { AppText } from './AppText';
import { Icon } from './Icon';

type Props = {
  title: string;
  meta?: string | null;
  isDone: boolean;
  isPrivate: boolean;
  /** Given where the check was tapped, for the celebration. */
  onToggle: (at?: ScreenPoint) => void;
  /** Opens the item to edit it, from a tap anywhere beside the check circle. */
  onOpen?: () => void;
  /** Opens the phone's calendar for it; left out where there's no calendar. */
  onCalendar?: () => void;
};

/** A to-do, habit or step: check circle, title, meta line and a lock when private. */
export function CheckRow({ title, meta, isDone, isPrivate, onToggle, onOpen, onCalendar }: Props) {
  const palette = useTheme();
  const text = (
    <>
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
    </>
  );
  return (
    <View style={[styles.row, { borderBottomColor: palette.line }]}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityLabel={title}
        accessibilityState={{ checked: isDone }}
        hitSlop={8}
        onPress={(event) => onToggle(pointOf(event))}
        style={[
          styles.check,
          isDone
            ? { backgroundColor: palette.accent, borderColor: palette.accent }
            : { borderColor: palette.off },
        ]}
      >
        {isDone ? <Icon name="check" color={palette.onBrand} size={18} /> : null}
      </Pressable>
      {onOpen ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Edit ${title}`}
          onPress={onOpen}
          style={styles.text}
        >
          {text}
        </Pressable>
      ) : (
        <View style={styles.text}>{text}</View>
      )}
      {isPrivate ? (
        <View accessible accessibilityLabel="Only you can see this">
          <Icon name="lock" color={palette.muted} size={16} />
        </View>
      ) : null}
      {onCalendar ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Add ${title} to calendar`}
          onPress={onCalendar}
          style={styles.calendar}
        >
          <Icon name="calendar" color={palette.muted} size={20} />
        </Pressable>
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
  calendar: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  doneTitle: { textDecorationLine: 'line-through' },
});
