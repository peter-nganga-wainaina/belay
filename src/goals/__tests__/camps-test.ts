import { canComplete, canMove, canRemove, currentCampIndex, placementIndex } from '../camps';

const DONE = new Date('2026-01-01T00:00:00Z');
// Two done camps, then two still to do: the current camp is index 2.
const steps = [{ doneAt: DONE }, { doneAt: DONE }, { doneAt: null }, { doneAt: null }];

test('the current camp is the first one not done', () => {
  expect(currentCampIndex(steps)).toBe(2);
});

test('when every camp is done there is no current camp left to do', () => {
  expect(currentCampIndex([{ doneAt: DONE }])).toBe(1);
});

describe('placing a new step', () => {
  test('with no place given it goes last', () => {
    expect(placementIndex(steps)).toBe(4);
  });

  test('at the current camp it becomes the next camp', () => {
    expect(placementIndex(steps, 2)).toBe(2);
  });

  test('below the current camp it is moved up to the current camp', () => {
    expect(placementIndex(steps, 0)).toBe(2);
  });

  test('past the end it goes last', () => {
    expect(placementIndex(steps, 9)).toBe(4);
  });
});

describe('moving a camp', () => {
  test('a camp to do can move higher', () => {
    expect(canMove(steps, 2, 'higher')).toBe(true);
  });

  test('a camp above the current one can move lower', () => {
    expect(canMove(steps, 3, 'lower')).toBe(true);
  });

  test('the current camp cannot move lower, below the done camps', () => {
    expect(canMove(steps, 2, 'lower')).toBe(false);
  });

  test('the last camp cannot move higher', () => {
    expect(canMove(steps, 3, 'higher')).toBe(false);
  });

  test('a done camp cannot move', () => {
    expect(canMove(steps, 1, 'higher')).toBe(false);
  });
});

describe('removing a camp', () => {
  test('a camp to do can be removed', () => {
    expect(canRemove(steps, 3)).toBe(true);
  });

  test('a done camp cannot be removed', () => {
    expect(canRemove(steps, 0)).toBe(false);
  });

  test('the only camp cannot be removed', () => {
    expect(canRemove([{ doneAt: null }], 0)).toBe(false);
  });
});

describe('completing a camp', () => {
  test('the current camp can be completed', () => {
    expect(canComplete(steps, 2)).toBe(true);
  });

  test('a camp above the current one cannot be completed yet', () => {
    expect(canComplete(steps, 3)).toBe(false);
  });
});
