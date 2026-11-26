import { confettiFrames, makeConfetti } from '../confetti';

/** A fixed sequence standing in for Math.random, so pieces are repeatable. */
function sequence(...values: number[]) {
  let index = 0;
  return () => values[index++ % values.length]!;
}

test('makes the number of pieces asked for, in the celebration colours', () => {
  const pieces = makeConfetti(10, sequence(0.5));

  expect(pieces).toHaveLength(10);
  expect(new Set(pieces.map((piece) => piece.color)).size).toBe(5);
});

describe('a piece of confetti', () => {
  const [piece] = makeConfetti(1, sequence(0.75, 0.5, 0.5, 0.5, 0.5));
  const frames = confettiFrames(piece!);

  test('starts where the burst happens, fully visible', () => {
    expect(frames[0]).toMatchObject({ time: 0, x: 0, y: 0, opacity: 1 });
  });

  test('is thrown upwards first, then falls under gravity', () => {
    const heights = frames.map((frame) => frame.y);
    const highest = Math.min(...heights);

    expect(highest).toBeLessThan(0);
    expect(heights.at(-1)!).toBeGreaterThan(highest);
  });

  test('fades out completely by the end', () => {
    expect(frames.at(-1)!.opacity).toBe(0);
  });

  test('frames run in time order from 0 to 1', () => {
    const times = frames.map((frame) => frame.time);

    expect(times).toEqual([...times].sort((a, b) => a - b));
    expect(times.at(-1)).toBe(1);
  });
});
