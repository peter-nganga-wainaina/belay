import { hikerFeet, hikerSpot, MOUNTAIN_WIDTH, mountainLayout, walkedTrail } from '../mountain';

test('the same seed always draws the same mountain', () => {
  expect(mountainLayout(3, 42)).toEqual(mountainLayout(3, 42));
});

test('different seeds draw different ridges', () => {
  expect(mountainLayout(3, 42).rock).not.toEqual(mountainLayout(3, 43).rock);
});

test('there is one camp per step, climbing upwards', () => {
  const { camps } = mountainLayout(4, 1);

  expect(camps).toHaveLength(4);
  const heights = camps.map((camp) => camp.y);
  expect(heights).toEqual([...heights].sort((a, b) => b - a));
});

test('camps zig-zag from one side of the mountain to the other', () => {
  const { camps } = mountainLayout(4, 1);
  const centre = MOUNTAIN_WIDTH / 2;

  expect(camps.map((camp) => camp.x < centre)).toEqual([true, false, true, false]);
});

test('every camp sits within the picture', () => {
  const { camps, height } = mountainLayout(12, 7);

  for (const camp of camps) {
    expect(camp.x).toBeGreaterThan(0);
    expect(camp.x).toBeLessThan(MOUNTAIN_WIDTH);
    expect(camp.y).toBeGreaterThan(0);
    expect(camp.y).toBeLessThan(height);
  }
});

test('a goal with more steps gets a taller mountain', () => {
  expect(mountainLayout(6, 1).height).toBeGreaterThan(mountainLayout(2, 1).height);
});

test('the trail runs from the foot of the mountain through each camp to the summit', () => {
  const { trail, camps, summit, height } = mountainLayout(3, 1);

  expect(trail).toEqual([{ x: MOUNTAIN_WIDTH / 2, y: height }, ...camps, summit]);
});

describe('the walked part of the trail', () => {
  test('before any camp is done, it reaches the first camp', () => {
    const layout = mountainLayout(3, 1);

    expect(walkedTrail(layout, 0)).toEqual(layout.trail.slice(0, 2));
  });

  test('it reaches the current camp', () => {
    const layout = mountainLayout(3, 1);

    expect(walkedTrail(layout, 2).at(-1)).toEqual(layout.camps[2]);
  });

  test('once every camp is done, it reaches the summit', () => {
    const layout = mountainLayout(3, 1);

    expect(walkedTrail(layout, 3)).toEqual(layout.trail);
  });
});

describe('where the hiker stands', () => {
  test('at the current camp', () => {
    const layout = mountainLayout(3, 1);

    expect(hikerSpot(layout, 1)).toEqual(layout.camps[1]);
  });

  test('on the summit once every camp is done', () => {
    const layout = mountainLayout(3, 1);

    expect(hikerSpot(layout, 3)).toEqual(layout.summit);
  });
});

describe("the hiker's feet", () => {
  test('stand just above the current camp', () => {
    const layout = mountainLayout(3, 1);
    const camp = layout.camps[1]!;

    expect(hikerFeet(layout, 1)).toEqual({ x: camp.x, y: camp.y - 22 });
  });

  test('stand on the summit once every camp is done', () => {
    const layout = mountainLayout(3, 1);

    expect(hikerFeet(layout, 3)).toEqual({ x: layout.summit.x, y: layout.summit.y - 6 });
  });
});
