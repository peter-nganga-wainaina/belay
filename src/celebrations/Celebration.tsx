// The small party when something's done: a buzz, "+10 XP" floating up from where it was tapped,
// and a burst of confetti unless the phone asks for less motion. Drawn over every screen, and
// never in the way of a tap.
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  AccessibilityInfo,
  Animated,
  type GestureResponderEvent,
  Platform,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';

import { AppText } from '@/components/AppText';
import { useServices } from '@/services/ServicesContext';
import { useTheme } from '@/theme/useTheme';

export type ScreenPoint = { x: number; y: number };

type Celebrate = (at?: ScreenPoint) => void;

const CelebrateContext = createContext<Celebrate | null>(null);

/** Where a press landed, when the event says. */
export function pointOf(event: GestureResponderEvent | undefined): ScreenPoint | undefined {
  const touch = event?.nativeEvent;
  return touch ? { x: touch.pageX, y: touch.pageY } : undefined;
}

export function useCelebrate(): Celebrate {
  const celebrate = useContext(CelebrateContext);
  if (!celebrate) throw new Error('useCelebrate must be used inside a CelebrationProvider');
  return celebrate;
}

type Burst = { id: number; at?: ScreenPoint };

export function CelebrationProvider({ children }: { children: ReactNode }) {
  const { haptics } = useServices();
  const reduceMotion = useReduceMotion();
  const [bursts, setBursts] = useState<Burst[]>([]);
  const nextId = useRef(0);

  const celebrate = useCallback<Celebrate>(
    (at) => {
      haptics.success();
      const id = nextId.current++;
      setBursts((current) => [...current, { id, at }]);
    },
    [haptics],
  );
  const finish = useCallback(
    (id: number) => setBursts((current) => current.filter((burst) => burst.id !== id)),
    [],
  );

  return (
    <CelebrateContext.Provider value={celebrate}>
      <View style={styles.fill}>
        {children}
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          {bursts.map((burst) => (
            <BurstView
              key={burst.id}
              burst={burst}
              withConfetti={!reduceMotion}
              onFinish={finish}
            />
          ))}
        </View>
      </View>
    </CelebrateContext.Provider>
  );
}

function useReduceMotion(): boolean {
  const [reduceMotion, setReduceMotion] = useState(false);
  useEffect(() => {
    let isMounted = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((isOn) => isMounted && setReduceMotion(isOn))
      .catch((error) => console.warn('Could not read the reduce motion setting', error));
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => {
      isMounted = false;
      subscription.remove();
    };
  }, []);
  return reduceMotion;
}

// The prototype's timings: the XP rises 60pt over 0.9s; confetti falls for about a second.
const DURATION_MS = 950;
const RISE = 60;
const XP_WIDTH = 100;
// The prototype's confetti: brand flame, maroon and cocoa, with a gold and a rose.
const CONFETTI_COLORS = ['#ff8a1f', '#7d1d3a', '#ffc23d', '#c0486b', '#7a4b33'];
const PIECES = 40;
// Sampled along each piece's arc, as Animated can only interpolate between fixed points.
const STEPS = [0, 0.25, 0.5, 0.75, 1];

type Piece = { color: string; size: number; xs: number[]; ys: number[]; turns: number };

function randomPieces(): Piece[] {
  return Array.from({ length: PIECES }, (_, i) => {
    const angle = Math.random() * Math.PI * 2;
    const speed = 90 + Math.random() * 150;
    const vx = Math.cos(angle) * speed;
    const vy = Math.sin(angle) * speed - 140;
    return {
      color: CONFETTI_COLORS[i % CONFETTI_COLORS.length]!,
      size: 5 + Math.random() * 5,
      // Thrown out and up, then pulled down.
      xs: STEPS.map((t) => vx * t),
      ys: STEPS.map((t) => vy * t + 420 * t * t),
      turns: 1 + Math.random() * 2,
    };
  });
}

function BurstView({
  burst,
  withConfetti,
  onFinish,
}: {
  burst: Burst;
  withConfetti: boolean;
  /** Stable, so the animation runs once. */
  onFinish: (id: number) => void;
}) {
  const palette = useTheme();
  const window = useWindowDimensions();
  const origin = burst.at ?? { x: window.width / 2, y: window.height * 0.4 };
  // Nudged in from the screen's edges, so a tap near one doesn't cut the label off.
  const labelCentre = Math.min(Math.max(origin.x, XP_WIDTH / 2), window.width - XP_WIDTH / 2);
  const [progress] = useState(() => new Animated.Value(0));
  const [pieces] = useState(randomPieces);

  useEffect(() => {
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: DURATION_MS,
      // The web has no native driver; there it runs in JavaScript.
      useNativeDriver: Platform.OS !== 'web',
    });
    animation.start(() => onFinish(burst.id));
    return () => animation.stop();
  }, [progress, onFinish, burst.id]);

  return (
    <View style={[styles.origin, { left: origin.x, top: origin.y }]}>
      {withConfetti ? (
        <View testID="confetti">
          {pieces.map((piece, i) => (
            <Animated.View
              key={i}
              style={[
                styles.piece,
                {
                  width: piece.size * 2,
                  height: piece.size,
                  backgroundColor: piece.color,
                  opacity: progress.interpolate({
                    inputRange: [0, 0.6, 1],
                    outputRange: [1, 1, 0],
                  }),
                  transform: [
                    {
                      translateX: progress.interpolate({
                        inputRange: STEPS,
                        outputRange: piece.xs,
                      }),
                    },
                    {
                      translateY: progress.interpolate({
                        inputRange: STEPS,
                        outputRange: piece.ys,
                      }),
                    },
                    {
                      rotate: progress.interpolate({
                        inputRange: [0, 1],
                        outputRange: ['0deg', `${piece.turns * 360}deg`],
                      }),
                    },
                  ],
                },
              ]}
            />
          ))}
        </View>
      ) : null}
      <Animated.View
        style={[
          styles.xp,
          {
            left: labelCentre - origin.x - XP_WIDTH / 2,
            opacity: progress.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
            transform: [
              { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [0, -RISE] }) },
            ],
          },
        ]}
      >
        <AppText weight="extrabold" size={22} style={{ color: palette.flame }}>
          +10 XP
        </AppText>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  origin: { position: 'absolute', width: 0, height: 0 },
  piece: { position: 'absolute', borderRadius: 1 },
  // Centred over the tap, a little above the finger.
  xp: { position: 'absolute', width: XP_WIDTH, top: -40, alignItems: 'center' },
});
