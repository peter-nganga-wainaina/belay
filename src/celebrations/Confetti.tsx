import { useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';

/** About how long a burst takes to fall, in the prototype. */
export const CONFETTI_MS = 950;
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

/**
 * A burst of confetti from where it's placed (a zero-size spot), thrown out as `progress` goes
 * from 0 to 1. Leave it out when the phone asks for less motion.
 */
export function Confetti({ progress }: { progress: Animated.Value }) {
  const [pieces] = useState(randomPieces);
  return (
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
              opacity: progress.interpolate({ inputRange: [0, 0.6, 1], outputRange: [1, 1, 0] }),
              transform: [
                { translateX: progress.interpolate({ inputRange: STEPS, outputRange: piece.xs }) },
                { translateY: progress.interpolate({ inputRange: STEPS, outputRange: piece.ys }) },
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
  );
}

const styles = StyleSheet.create({
  piece: { position: 'absolute', borderRadius: 1 },
});
