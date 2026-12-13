import { Pressable, StyleSheet } from 'react-native';

import { useTheme } from '@/theme/useTheme';
import { formatXp } from '@/xp/Xp';

import { AppText } from './AppText';
import { Icon } from './Icon';

/** The XP balance beside the streak pill; opens the streak screen, where freezes are bought. */
export function XpPill({ balance, onPress }: { balance: number; onPress: () => void }) {
  const palette = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${formatXp(balance)} XP. Open your streak and freezes`}
      onPress={onPress}
      style={[styles.pill, { backgroundColor: palette.soft }]}
    >
      <Icon name="bolt" color={palette.accent} size={18} />
      <AppText weight="bold" size={16} style={{ color: palette.accent }}>
        {formatXp(balance)}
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
    paddingHorizontal: 11,
    minHeight: 44,
  },
});
