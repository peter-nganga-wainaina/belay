import { useEffect, useMemo, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';

import { CONFETTI_DURATION_MS, confettiFrames, makeConfetti } from '@/goals/confetti';
import { type Point } from '@/goals/mountain';
import { USE_NATIVE_DRIVER } from '@/lib/useReducedMotion';

type Props = { at: Point; onEnd: () => void };

/** One burst of confetti from `at`, played once. */
export function Confetti({ at, onEnd }: Props) {
  const [progress] = useState(() => new Animated.Value(0));
  const pieces = useMemo(
    () => makeConfetti(70).map((piece) => ({ piece, frames: confettiFrames(piece) })),
    [],
  );

  useEffect(() => {
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: CONFETTI_DURATION_MS,
      easing: Easing.linear,
      useNativeDriver: USE_NATIVE_DRIVER,
    });
    animation.start(({ finished }) => {
      if (finished) onEnd();
    });
    return () => animation.stop();
  }, [progress, onEnd]);

  return (
    <View testID="confetti" pointerEvents="none" style={[styles.origin, { left: at.x, top: at.y }]}>
      {pieces.map(({ piece, frames }, index) => {
        const inputRange = frames.map((frame) => frame.time);
        const track = (values: number[] | string[]) =>
          progress.interpolate({ inputRange, outputRange: values as number[] });
        return (
          <Animated.View
            key={index}
            style={{
              position: 'absolute',
              width: piece.size * 2,
              height: piece.size,
              marginLeft: -piece.size,
              marginTop: -piece.size / 2,
              backgroundColor: piece.color,
              opacity: track(frames.map((frame) => frame.opacity)),
              transform: [
                { translateX: track(frames.map((frame) => frame.x)) },
                { translateY: track(frames.map((frame) => frame.y)) },
                { rotate: track(frames.map((frame) => `${frame.rotation}rad`)) },
              ],
            }}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  origin: { position: 'absolute', width: 0, height: 0 },
});
