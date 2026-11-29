import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Animated, Platform, StyleSheet, View } from 'react-native';

import { Confetti, CONFETTI_MS } from '@/celebrations/Confetti';
import { useReduceMotion } from '@/celebrations/useReduceMotion';
import { AppText } from '@/components/AppText';
import { CelebrationScreen } from '@/components/CelebrationScreen';
import { Icon } from '@/components/Icon';
import { useGoals } from '@/goals/useGoals';
import { useServices } from '@/services/ServicesContext';
import { useTheme } from '@/theme/useTheme';

/** Full screen when a goal's last camp is done. */
export default function SummitScreen() {
  const palette = useTheme();
  const { haptics } = useServices();
  const reduceMotion = useReduceMotion();
  const { goalId } = useLocalSearchParams<{ goalId: string }>();
  const goal = useGoals().data?.find((candidate) => candidate.id === goalId);
  const [burst] = useState(() => new Animated.Value(0));

  useEffect(() => {
    haptics.success();
    Animated.timing(burst, {
      toValue: 1,
      duration: CONFETTI_MS,
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }, [haptics, burst]);

  // Back where the climb was finished: Today, or the mountain under the camp sheet this replaced.
  // Opened from a link, there's nothing underneath, so it goes on to the mountain.
  const close = () => (router.canGoBack() ? router.back() : router.replace(`/goals/${goalId}`));

  return (
    <CelebrationScreen
      art={
        <View style={styles.art}>
          <Icon name="flag" color={palette.flame} size={120} />
          {!reduceMotion ? (
            <View style={styles.burst}>
              <Confetti progress={burst} />
            </View>
          ) : null}
        </View>
      }
      title="Summit reached"
      message="Every camp climbed. Take a moment to enjoy the view."
      onContinue={close}
    >
      {goal ? (
        <AppText weight="bold" size={20} style={[styles.goal, { color: palette.onBrand }]}>
          “{goal.title}”
        </AppText>
      ) : null}
    </CelebrationScreen>
  );
}

const styles = StyleSheet.create({
  art: { alignItems: 'center', marginBottom: 10 },
  burst: { position: 'absolute', top: 40, left: '50%' },
  goal: { textAlign: 'center' },
});
