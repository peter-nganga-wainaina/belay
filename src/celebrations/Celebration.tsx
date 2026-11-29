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

import { Confetti, CONFETTI_MS } from './Confetti';
import { useReduceMotion } from './useReduceMotion';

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

// The prototype's timings: the XP rises 60pt as the confetti falls.
const RISE = 60;
const XP_WIDTH = 100;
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

  useEffect(() => {
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: CONFETTI_MS,
      // The web has no native driver; there it runs in JavaScript.
      useNativeDriver: Platform.OS !== 'web',
    });
    animation.start(() => onFinish(burst.id));
    return () => animation.stop();
  }, [progress, onFinish, burst.id]);

  return (
    <View style={[styles.origin, { left: origin.x, top: origin.y }]}>
      {withConfetti ? <Confetti progress={progress} /> : null}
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
  // Centred over the tap, a little above the finger.
  xp: { position: 'absolute', width: XP_WIDTH, top: -40, alignItems: 'center' },
});
