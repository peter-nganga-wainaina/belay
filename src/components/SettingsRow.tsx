import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme/useTheme';

import { AppText } from './AppText';
import { Icon, type IconName } from './Icon';

type Props = {
  icon: IconName;
  title: string;
  /** What's set now, such as "Reminders on · check-in 20:00". */
  summary?: string;
  onPress: () => void;
  /** Leaves off the line under the row, for the last one in a group. */
  isLast?: boolean;
};

/** One row of the Settings list: an icon, a title with its summary, and a chevron. */
export function SettingsRow({ icon, title, summary, onPress, isLast }: Props) {
  const palette = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={summary}
      onPress={onPress}
      style={[
        styles.row,
        isLast ? null : { borderBottomWidth: 1, borderBottomColor: palette.line },
      ]}
    >
      <View style={[styles.icon, { backgroundColor: palette.soft }]}>
        <Icon name={icon} color={palette.accent} size={20} />
      </View>
      <View style={styles.text}>
        <AppText weight="semibold">{title}</AppText>
        {summary ? (
          <AppText muted size={13}>
            {summary}
          </AppText>
        ) : null}
      </View>
      <Icon name="chevronRight" color={palette.muted} size={18} />
    </Pressable>
  );
}

/** A rounded box that holds SettingsRows. */
export function SettingsGroup({ children }: { children: React.ReactNode }) {
  const palette = useTheme();
  return <View style={[styles.group, { borderColor: palette.line }]}>{children}</View>;
}

const styles = StyleSheet.create({
  group: { borderWidth: 2, borderRadius: 22, overflow: 'hidden' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 14,
    paddingHorizontal: 16,
    minHeight: 64,
  },
  icon: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, gap: 2 },
});
