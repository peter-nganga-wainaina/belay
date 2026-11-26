// The geometry of a goal's mountain, ported from renderPath() in prototype.html. All
// coordinates are in a picture MOUNTAIN_WIDTH wide whose height grows with the number of
// camps; the screen scales it to fit.

export const MOUNTAIN_WIDTH = 360;

const CENTRE = MOUNTAIN_WIDTH / 2;
/** y of the mountain's peak area; the summit flag stands just above it. */
const TOP = 70;
/** Vertical distance between camps. */
const CAMP_GAP = 86;
/** The highest camp sits this far below TOP, leaving room for the summit. */
const HIGHEST_CAMP_DROP = 118;
/** Space below the lowest camp for the trail's start and the trees. */
const FOOT = 78;
const MAX_HALF_WIDTH = 190;
const RIDGE_STEP = 24;

export type Point = { x: number; y: number };

export type MountainLayout = {
  height: number;
  /** The mountain's outline, its shaded right side and its snow cap. */
  rock: Point[];
  shade: Point[];
  snow: Point[];
  /** Triangles along the foot of the mountain. */
  trees: [Point, Point, Point][];
  /** Bottom camp first. */
  camps: Point[];
  summit: Point;
  /** From the foot of the mountain, through every camp, to the summit. */
  trail: Point[];
};

export function mountainLayout(stepCount: number, seed: number): MountainLayout {
  const highestCampY = TOP + HIGHEST_CAMP_DROP;
  const lowestCampY = highestCampY + (stepCount - 1) * CAMP_GAP;
  const height = lowestCampY + FOOT;
  // Half the mountain's width at height y: a curve that widens towards the bottom.
  const halfWidth = (y: number) =>
    MAX_HALF_WIDTH * Math.sqrt(Math.max(0, (y - TOP + 6) / (height - TOP)));
  const random = seededRandom(seed);

  const left: Point[] = [];
  const right: Point[] = [];
  for (let y = TOP + 14; y <= height; y += RIDGE_STEP) {
    // Near the peak the ridge is smoother, so the snow cap stays neat.
    const jaggedness = y > TOP + 40 ? 14 : 5;
    left.push({ x: CENTRE - halfWidth(y) + (random() - 0.5) * jaggedness, y });
    right.push({ x: CENTRE + halfWidth(y) + (random() - 0.5) * jaggedness, y });
  }
  const peak = { x: CENTRE, y: TOP - 8 };
  const rock = [
    peak,
    ...left,
    { x: -10, y: height },
    { x: MOUNTAIN_WIDTH + 10, y: height },
    ...[...right].reverse(),
  ];
  const shade = [
    peak,
    ...right,
    { x: MOUNTAIN_WIDTH + 10, y: height },
    { x: CENTRE + 25, y: height },
    { x: CENTRE + 12, y: TOP + 90 },
    { x: CENTRE + 6, y: TOP + 30 },
  ];
  const snowLeft = halfWidth(TOP + 36) * 0.95;
  const snowRight = halfWidth(TOP + 40) * 0.95;
  const snow = [
    peak,
    { x: CENTRE + snowRight, y: TOP + 40 },
    { x: CENTRE + 14, y: TOP + 30 },
    { x: CENTRE + 7, y: TOP + 44 },
    { x: CENTRE - 2, y: TOP + 31 },
    { x: CENTRE - 12, y: TOP + 42 },
    { x: CENTRE - snowLeft, y: TOP + 36 },
  ];

  const camps = Array.from({ length: stepCount }, (_, index) => {
    const y = lowestCampY - index * CAMP_GAP;
    const side = index % 2 === 0 ? -1 : 1;
    return { x: CENTRE + side * Math.min(86, halfWidth(y) - 42), y };
  });
  const summit = { x: CENTRE, y: TOP + 2 };

  const trees: [Point, Point, Point][] = [];
  for (let index = 0; index < 15; index++) {
    const x = index * 25 + random() * 12 - 4;
    const y = height - 2 - random() * 8;
    const size = 12 + random() * 12;
    trees.push([
      { x, y: y - size * 1.7 },
      { x: x - size / 2, y },
      { x: x + size / 2, y },
    ]);
  }

  return {
    height,
    rock,
    shade,
    snow,
    trees,
    camps,
    summit,
    trail: [{ x: CENTRE, y: height }, ...camps, summit],
  };
}

/** The trail walked so far: from the foot to the current camp, or to the summit when done. */
export function walkedTrail(layout: MountainLayout, doneCount: number): Point[] {
  return layout.trail.slice(0, doneCount + 2);
}

export function hikerSpot(layout: MountainLayout, doneCount: number): Point {
  return layout.camps[doneCount] ?? layout.summit;
}

/** A small repeatable random number generator (Park–Miller), as in the prototype. */
function seededRandom(seed: number): () => number {
  const modulus = 2147483647;
  let state = Math.abs(Math.trunc(seed)) % modulus || 1;
  return () => {
    state = (state * 16807) % modulus;
    return state / modulus;
  };
}

/** Where the hiker's feet go: a little above the current camp, or on the summit. */
export function hikerFeet(layout: MountainLayout, doneCount: number): Point {
  const spot = hikerSpot(layout, doneCount);
  const lift = doneCount < layout.camps.length ? 22 : 6;
  return { x: spot.x, y: spot.y - lift };
}
