import { StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { useTheme } from '@/theme/useTheme';

import { AppText } from './AppText';

const SIZE = 60;
const STROKE = 7;
const RADIUS = 24;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/** The prototype's habit ring: a flame arc for the share done, with "done/total" inside. */
export function ProgressRing({ done, total }: { done: number; total: number }) {
  const palette = useTheme();
  const share = total === 0 ? 0 : done / total;
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={`${done} of ${total} habits done today`}
      accessibilityValue={{ min: 0, max: total, now: done }}
      style={styles.ring}
    >
      {/* Rotated so the arc starts at 12 o'clock. */}
      <Svg width={SIZE} height={SIZE} viewBox="0 0 60 60" style={styles.rotated}>
        <Circle cx={30} cy={30} r={RADIUS} fill="none" stroke={palette.off} strokeWidth={STROKE} />
        <Circle
          cx={30}
          cy={30}
          r={RADIUS}
          fill="none"
          stroke={palette.flame}
          strokeWidth={STROKE}
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={CIRCUMFERENCE * (1 - share)}
        />
      </Svg>
      <View style={styles.label}>
        <AppText weight="bold" size={14}>
          {done}/{total}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  ring: { width: SIZE, height: SIZE },
  rotated: { transform: [{ rotate: '-90deg' }] },
  label: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
