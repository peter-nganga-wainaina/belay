import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, Line, Polygon, Polyline, Rect } from 'react-native-svg';

import { currentCampIndex } from '@/goals/camps';
import { type GoalStep } from '@/goals/Goal';
import {
  hikerFeet,
  MOUNTAIN_WIDTH,
  mountainLayout,
  type Point,
  walkedTrail,
} from '@/goals/mountain';
import { USE_NATIVE_DRIVER, useReducedMotion } from '@/lib/useReducedMotion';
import { useTheme } from '@/theme/useTheme';

import { AppText } from './AppText';
import { Confetti } from './Confetti';
import { Hiker } from './Hiker';
import { Icon } from './Icon';

type Props = {
  steps: GoalStep[];
  seed: number;
  /** Leave out to show the mountain read-only, as for a partner's goal. */
  onCampPress?: (stepId: string) => void;
};

type CampState = 'done' | 'current' | 'later';

const CAMP_VALUES: Record<CampState, string> = {
  done: 'done',
  current: 'current camp',
  later: 'not yet',
};

// Fixed colours from the prototype: the snow, labels and camps sit on the mountain picture,
// which has its own colours in both schemes.
const SNOW = '#fbf4ef';
const LABEL_INK = '#56331f';
const TRAIL = '#f3dccd';
const FLAGPOLE = '#2b1a12';

const points = (list: Point[]) => list.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

/** A goal drawn as a mountain: one camp per step, the hiker at the current one. */
export function Mountain({ steps, seed, onCampPress }: Props) {
  const palette = useTheme();
  const layout = useMemo(() => mountainLayout(steps.length, seed), [steps.length, seed]);
  const { height } = layout;
  const doneCount = currentCampIndex(steps);
  const isFinished = doneCount >= steps.length;
  const left = (x: number) => `${(x / MOUNTAIN_WIDTH) * 100}%` as const;
  const top = (y: number) => `${(y / height) * 100}%` as const;
  const flagTop = layout.summit.y;
  const hiker = useHikerWalk(hikerFeet(layout, doneCount), doneCount);

  return (
    <View
      testID="mountain"
      style={[styles.frame, { aspectRatio: MOUNTAIN_WIDTH / height }]}
      onLayout={(event) => hiker.setFrameWidth(event.nativeEvent.layout.width)}
    >
      <Svg
        viewBox={`0 0 ${MOUNTAIN_WIDTH} ${height}`}
        preserveAspectRatio="xMidYMid slice"
        style={styles.fill}
        aria-hidden
      >
        <Rect width={MOUNTAIN_WIDTH} height={height} fill={palette.sky} />
        <Circle cx={300} cy={90} r={24} fill={palette.sun} />
        <Polygon
          fill={palette.farRidge}
          points={`-10,${height} -10,${height * 0.42} 50,${height * 0.3} 100,${height * 0.38} 140,${height * 0.47} 150,${height}`}
        />
        <Polygon
          fill={palette.nearRidge}
          points={`210,${height} 280,${height * 0.27} 320,${height * 0.34} 370,${height * 0.25} 370,${height}`}
        />
        <Polygon fill={palette.rock} points={points(layout.rock)} />
        <Polygon fill={palette.rockShade} points={points(layout.shade)} />
        <Polygon fill={SNOW} points={points(layout.snow)} />
        <Polyline
          points={points(layout.trail)}
          fill="none"
          stroke={TRAIL}
          strokeWidth={3}
          strokeDasharray="4 7"
          strokeLinecap="round"
          opacity={0.75}
        />
        <Polyline
          points={points(walkedTrail(layout, doneCount))}
          fill="none"
          stroke={palette.flame}
          strokeWidth={4}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {layout.trees.map((tree, index) => (
          <Polygon key={index} fill={palette.tree} points={points(tree)} />
        ))}
        <Line
          x1={180}
          y1={flagTop}
          x2={180}
          y2={flagTop - 36}
          stroke={FLAGPOLE}
          strokeWidth={2.5}
        />
        <Polygon
          points={`181,${flagTop - 36} 204,${flagTop - 29} 181,${flagTop - 22}`}
          fill={isFinished ? palette.flame : palette.maroon}
        />
      </Svg>

      <View style={[styles.summit, { top: top(layout.summit.y - 24) }]}>
        <AppText weight="bold" size={12} style={{ color: LABEL_INK }}>
          {isFinished ? 'Summit reached' : 'Summit'}
        </AppText>
      </View>

      {steps.map((step, index) => {
        const spot = layout.camps[index]!;
        const state: CampState =
          index < doneCount ? 'done' : index === doneCount ? 'current' : 'later';
        return (
          <View
            key={step.id}
            pointerEvents="box-none"
            style={[styles.campSpot, { left: left(spot.x), top: top(spot.y) }]}
          >
            <Camp
              label={`Camp ${index + 1}: ${step.title}`}
              state={state}
              onPress={onCampPress ? () => onCampPress(step.id) : undefined}
            />
            <View pointerEvents="none" style={styles.campLabel}>
              <AppText
                weight="semibold"
                size={12}
                numberOfLines={2}
                style={[styles.campLabelText, labelStyles[state]]}
              >
                {step.title}
              </AppText>
            </View>
          </View>
        );
      })}

      {hiker.isPlaced ? (
        <Animated.View
          pointerEvents="none"
          style={[styles.hiker, { transform: hiker.position.getTranslateTransform() }]}
        >
          <Bobbing>
            <Hiker />
          </Bobbing>
        </Animated.View>
      ) : null}

      {hiker.burst ? (
        <Confetti key={hiker.burst.key} at={hiker.burst.at} onEnd={hiker.clearBurst} />
      ) : null}
    </View>
  );
}

function Camp({
  label,
  state,
  onPress,
}: {
  label: string;
  state: CampState;
  onPress?: () => void;
}) {
  const palette = useTheme();
  const look = {
    done: { face: SNOW, shadow: '#d4c0b5', icon: palette.maroon, glyph: 'check' },
    current: {
      face: palette.flame,
      shadow: palette.flameShadow,
      icon: palette.onBrand,
      glyph: 'flame',
    },
    later: {
      face: 'rgba(255,255,255,0.16)',
      shadow: 'rgba(0,0,0,0.2)',
      icon: 'rgba(255,255,255,0.75)',
      glyph: 'lock',
    },
  }[state];
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : 'image'}
      disabled={!onPress}
      accessibilityLabel={label}
      accessibilityValue={{ text: CAMP_VALUES[state] }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.camp,
        {
          backgroundColor: look.face,
          borderBottomColor: look.shadow,
          borderBottomWidth: pressed ? 0 : 5,
          marginTop: pressed ? 5 : 0,
        },
      ]}
    >
      {state === 'current' ? <PulseRing color={palette.flame} /> : null}
      <Icon name={look.glyph as 'check' | 'flame' | 'lock'} color={look.icon} size={22} />
    </Pressable>
  );
}

const CAMP_WIDTH = 50;
const CAMP_HEIGHT = 46;
const LABEL_WIDTH = 128;

const styles = StyleSheet.create({
  frame: { width: '100%', borderRadius: 28, overflow: 'hidden' },
  fill: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  summit: {
    position: 'absolute',
    left: '50%',
    marginLeft: 32,
    backgroundColor: '#ffffff',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  // A zero-size anchor at the camp's spot; the camp and its label centre on it.
  campSpot: { position: 'absolute', width: 0, height: 0, alignItems: 'center' },
  camp: {
    position: 'absolute',
    top: -CAMP_HEIGHT / 2,
    width: CAMP_WIDTH,
    height: CAMP_HEIGHT,
    borderRadius: CAMP_HEIGHT / 2,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  campLabel: {
    position: 'absolute',
    top: CAMP_HEIGHT / 2 + 8,
    width: LABEL_WIDTH,
    alignItems: 'center',
  },
  campLabelText: {
    color: LABEL_INK,
    textAlign: 'center',
    lineHeight: 15,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 10,
    overflow: 'hidden',
  },
  // Positioned by transform so the walk can run on the native thread; the offsets put the
  // hiker's feet (bottom centre of the 34 × 42 drawing) on the point it walks to.
  hiker: { position: 'absolute', left: -17, top: -42, zIndex: 2 },
  pulse: {
    position: 'absolute',
    top: -9,
    left: -9,
    right: -9,
    bottom: -9,
    borderRadius: 40,
    borderWidth: 4,
  },
});

const labelStyles = StyleSheet.create({
  done: { backgroundColor: 'rgba(251,244,239,0.95)' },
  current: { backgroundColor: '#ffffff', color: '#b85400' },
  later: { backgroundColor: 'rgba(251,244,239,0.62)' },
});

const WALK_MS = 1000;

/**
 * Keeps the hiker at its spot in on-screen points, and walks it up when a camp is done
 * while the mountain is showing, then bursts confetti. Less motion: it just moves.
 */
function useHikerWalk(feet: Point, doneCount: number) {
  const isReducedMotion = useReducedMotion();
  const [frameWidth, setFrameWidth] = useState(0);
  const [burst, setBurst] = useState<{ key: number; at: Point } | null>(null);
  const [position] = useState(() => new Animated.ValueXY());
  const shownDoneCount = useRef<number | null>(null);
  const scale = frameWidth / MOUNTAIN_WIDTH;
  const targetX = feet.x * scale;
  const targetY = feet.y * scale;

  useEffect(() => {
    if (frameWidth === 0) return;
    const previous = shownDoneCount.current;
    shownDoneCount.current = doneCount;
    const target = { x: targetX, y: targetY };
    if (previous === null || doneCount <= previous || isReducedMotion) {
      position.setValue(target);
      return;
    }
    const walk = Animated.timing(position, {
      toValue: target,
      duration: WALK_MS,
      // The prototype's ease: a gentle start and a soft arrival.
      easing: Easing.bezier(0.45, 0, 0.2, 1),
      useNativeDriver: USE_NATIVE_DRIVER,
    });
    walk.start(({ finished }) => {
      // Confetti pops just above the hiker's head.
      if (finished)
        setBurst((last) => ({ key: (last?.key ?? 0) + 1, at: { x: targetX, y: targetY - 32 } }));
    });
    return () => walk.stop();
  }, [doneCount, frameWidth, targetX, targetY, isReducedMotion, position]);

  const clearBurst = useCallback(() => setBurst(null), []);
  return { position, setFrameWidth, isPlaced: frameWidth > 0, burst, clearBurst };
}

/** The hiker's gentle up-and-down while standing at camp. */
function Bobbing({ children }: { children: ReactNode }) {
  const isReducedMotion = useReducedMotion();
  const [lift] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (isReducedMotion) return;
    const half = (toValue: number) =>
      Animated.timing(lift, {
        toValue,
        duration: 700,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: USE_NATIVE_DRIVER,
      });
    const loop = Animated.loop(Animated.sequence([half(-4), half(0)]));
    loop.start();
    return () => loop.stop();
  }, [isReducedMotion, lift]);
  return <Animated.View style={{ transform: [{ translateY: lift }] }}>{children}</Animated.View>;
}

/** The ring that pulses out from the current camp. */
function PulseRing({ color }: { color: string }) {
  const isReducedMotion = useReducedMotion();
  const [progress] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (isReducedMotion) return;
    const loop = Animated.loop(
      Animated.timing(progress, {
        toValue: 1,
        duration: 1600,
        easing: Easing.linear,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [isReducedMotion, progress]);
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.pulse,
        {
          borderColor: color,
          opacity: isReducedMotion
            ? 0.4
            : progress.interpolate({ inputRange: [0, 1], outputRange: [0.5, 0] }),
          transform: [
            {
              scale: isReducedMotion
                ? 1
                : progress.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1.25] }),
            },
          ],
        },
      ]}
    />
  );
}
