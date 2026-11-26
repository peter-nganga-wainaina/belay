import { Pressable, StyleSheet } from 'react-native';

import { useTheme } from '@/theme/useTheme';

import { AppText } from './AppText';
import { Icon } from './Icon';

/** The prototype's flame and day count beside the greeting. */
export function StreakPill({ streak, onPress }: { streak: number; onPress: () => void }) {
  const palette = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${streak} day streak`}
      onPress={onPress}
      style={[styles.pill, { backgroundColor: palette.soft }]}
    >
      <Icon name="flame" color={palette.flame} size={20} />
      <AppText weight="bold" size={17} style={{ color: palette.flameShadow }}>
        {streak}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: 99,
    paddingVertical: 8,
    paddingHorizontal: 12,
    minHeight: 44,
  },
});
