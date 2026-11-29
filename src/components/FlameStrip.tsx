import { type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { type StreakDay } from '@/streaks/Streak';
import { type Flame, flameStrip } from '@/streaks/streakViews';
import { useTheme } from '@/theme/useTheme';

import { AppText } from './AppText';
import { Icon } from './Icon';

type Props = {
  days: StreakDay[];
  /** 'brand' for the maroon full-screen celebration, where muted text wouldn't read. */
  tone?: 'ground' | 'brand';
  children?: ReactNode;
};

// The prototype's streak screen: faint white for unlit flames, softened white labels.
const ON_BRAND_OFF = 'rgba(255,255,255,0.22)';
const ON_BRAND_LABEL = 'rgba(255,255,255,0.7)';

/** Seven flames ending in Today: lit for days every habit was done, soft for rest days. */
export function FlameStrip({ days, tone = 'ground', children }: Props) {
  const palette = useTheme();
  const colours: Record<Flame, string> = {
    lit: palette.flame,
    soft: palette.flame,
    off: tone === 'brand' ? ON_BRAND_OFF : palette.off,
  };
  const labelColour = (isToday: boolean) =>
    tone === 'brand' ? { color: isToday ? palette.onBrand : ON_BRAND_LABEL } : undefined;
  return (
    <View style={styles.row}>
      <View accessible={false} accessibilityLabel="This week" style={styles.days}>
        {flameStrip(days).map((day) => (
          <View
            key={day.day}
            accessible
            accessibilityLabel={day.description}
            style={[styles.day, day.flame === 'soft' && styles.soft]}
          >
            <Icon name="flame" color={colours[day.flame]} size={22} />
            <AppText
              size={12}
              weight="bold"
              muted={tone === 'ground' && day.label !== 'Today'}
              style={[styles.label, labelColour(day.label === 'Today')]}
            >
              {day.label}
            </AppText>
          </View>
        ))}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  days: { flex: 1, flexDirection: 'row' },
  day: { flex: 1, alignItems: 'center', gap: 2 },
  soft: { opacity: 0.45 },
  label: { fontSize: 12 },
});
