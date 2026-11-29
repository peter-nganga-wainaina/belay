import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Animated, Platform, StyleSheet, View } from 'react-native';

import { Confetti, CONFETTI_MS } from '@/celebrations/Confetti';
import { useReduceMotion } from '@/celebrations/useReduceMotion';
import { AppText } from '@/components/AppText';
import { CelebrationScreen } from '@/components/CelebrationScreen';
import { FlameStrip } from '@/components/FlameStrip';
import { Icon } from '@/components/Icon';
import { useServices } from '@/services/ServicesContext';
import { type StreakSummary } from '@/streaks/Streak';
import { useStreak } from '@/streaks/useStreak';
import { useTheme } from '@/theme/useTheme';

// The prototype shows the old number for a moment, then ticks it up with a bump.
const TICK_AFTER_MS = 550;

/** Full screen, once a day, when the last daily habit is ticked. */
export default function DayDoneScreen() {
  const palette = useTheme();
  const { haptics } = useServices();
  const reduceMotion = useReduceMotion();
  const { refetch } = useStreak();
  // Asked for afresh: the tick that opened this screen may still be on its way to the server.
  const [fresh, setFresh] = useState<StreakSummary | null>(null);
  const [hasTicked, setHasTicked] = useState(false);
  const [bump] = useState(() => new Animated.Value(0));
  const [burst] = useState(() => new Animated.Value(0));

  useEffect(() => {
    refetch().then((result) => {
      if (result.data) setFresh(result.data);
      else console.warn('Could not refresh the streak', result.error);
    });
  }, [refetch]);

  useEffect(() => {
    if (!fresh) return;
    const timer = setTimeout(() => {
      setHasTicked(true);
      haptics.success();
      const useNativeDriver = Platform.OS !== 'web';
      Animated.parallel([
        Animated.sequence([
          Animated.timing(bump, { toValue: 1, duration: 200, useNativeDriver }),
          Animated.timing(bump, { toValue: 0, duration: 300, useNativeDriver }),
        ]),
        Animated.timing(burst, { toValue: 1, duration: CONFETTI_MS, useNativeDriver }),
      ]).start();
    }, TICK_AFTER_MS);
    return () => clearTimeout(timer);
  }, [fresh, haptics, bump, burst]);

  const number = fresh ? (hasTicked ? fresh.streak : Math.max(fresh.streak - 1, 0)) : null;
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  return (
    <CelebrationScreen
      art={
        <View style={styles.art}>
          <Icon name="flame" color={palette.flame} size={150} />
          {number !== null ? (
            <Animated.View
              accessible
              accessibilityLabel={hasTicked ? `${number} day streak` : undefined}
              style={{
                transform: [
                  { scale: bump.interpolate({ inputRange: [0, 1], outputRange: [1, 1.35] }) },
                ],
              }}
            >
              <AppText
                weight="extrabold"
                size={96}
                style={[styles.number, { color: palette.onBrand }]}
              >
                {number}
              </AppText>
            </Animated.View>
          ) : null}
          {hasTicked && !reduceMotion ? (
            <View style={styles.burst}>
              <Confetti progress={burst} />
            </View>
          ) : null}
        </View>
      }
      title="day streak"
      message="Every habit done today. That's the whole job. See you tomorrow."
      onContinue={close}
    >
      {fresh ? (
        <View style={styles.week}>
          <FlameStrip days={fresh.days} tone="brand" />
        </View>
      ) : null}
    </CelebrationScreen>
  );
}

const styles = StyleSheet.create({
  art: { alignItems: 'center' },
  number: { lineHeight: 100, marginTop: -6 },
  // From the middle of the number.
  burst: { position: 'absolute', bottom: 50, left: '50%' },
  week: { width: '100%', maxWidth: 300 },
});
