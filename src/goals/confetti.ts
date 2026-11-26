// The confetti burst when a camp is done, ported from burst() in prototype.html. The
// physics runs here once per piece; the screen only plays the resulting frames back.

const COLORS = ['#ff8a1f', '#7d1d3a', '#ffc23d', '#c0486b', '#7a4b33'];
/** The prototype ran one physics step per animation frame, at about 60 a second. */
const STEPS_PER_SECOND = 60;
const LONGEST_LIFE = 90;
/** Keep every nth step; the animation fills in between. */
const SAMPLE_EVERY = 5;

export type ConfettiPiece = {
  color: string;
  /** Half-width of the little rectangle, in points. */
  size: number;
  velocityX: number;
  velocityY: number;
  spin: number;
  /** How many steps the piece lasts before it has faded. */
  life: number;
};

/** One moment in a piece's flight. `time` runs 0 to 1 across the whole burst. */
export type ConfettiFrame = {
  time: number;
  x: number;
  y: number;
  rotation: number;
  opacity: number;
};

/** How long the whole burst lasts. */
export const CONFETTI_DURATION_MS = (LONGEST_LIFE / STEPS_PER_SECOND) * 1000;

export function makeConfetti(count: number, random: () => number = Math.random): ConfettiPiece[] {
  return Array.from({ length: count }, (_, index) => {
    const angle = random() * Math.PI * 2;
    const speed = 3 + random() * 7;
    return {
      color: COLORS[index % COLORS.length]!,
      size: 3 + random() * 4,
      velocityX: Math.cos(angle) * speed,
      // Thrown upwards a little more than outwards.
      velocityY: Math.sin(angle) * speed - 5,
      spin: random() * 6,
      life: 60 + random() * 30,
    };
  });
}

/** A piece's flight from the burst point (0, 0), sampled for playback. */
export function confettiFrames(piece: ConfettiPiece): ConfettiFrame[] {
  let { velocityX, velocityY, spin: rotation, life } = piece;
  let x = 0;
  let y = 0;
  const frames: ConfettiFrame[] = [];
  for (let step = 0; step <= LONGEST_LIFE; step++) {
    if (step % SAMPLE_EVERY === 0 || step === LONGEST_LIFE) {
      frames.push({
        time: step / LONGEST_LIFE,
        x,
        y,
        rotation,
        opacity: Math.max(0, Math.min(1, life / 30)),
      });
    }
    x += velocityX;
    y += velocityY;
    velocityY += 0.35;
    velocityX *= 0.98;
    rotation += 0.2;
    life -= 1;
  }
  return frames;
}
