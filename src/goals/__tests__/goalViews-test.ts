import { type Goal } from '../Goal';
import { goalSummary, nextGoalSteps, openGoals, placementChoices } from '../goalViews';

const DONE = new Date('2026-01-01T00:00:00Z');

function goal(id: string, steps: [title: string, isDone: boolean][], shared = true): Goal {
  return {
    id,
    title: `Goal ${id}`,
    shared,
    seed: 1,
    createdAt: DONE,
    completedAt: steps.every(([, isDone]) => isDone) ? DONE : null,
    steps: steps.map(([title, isDone]) => ({
      id: `${id}-${title}`,
      title,
      doneAt: isDone ? DONE : null,
    })),
  };
}

const trip = goal('trip', [
  ['Pick dates', true],
  ['Book flights', false],
  ['Pack', false],
]);
const finished = goal('run', [['Buy shoes', true]]);

describe('next goal steps for Today', () => {
  test('each unfinished goal offers its current camp, named after the goal', () => {
    expect(nextGoalSteps([trip, goal('read', [['Pick a book', false]], false)])).toEqual([
      {
        goalId: 'trip',
        stepId: 'trip-Book flights',
        title: 'Book flights',
        goalTitle: 'Goal trip',
        shared: true,
      },
      {
        goalId: 'read',
        stepId: 'read-Pick a book',
        title: 'Pick a book',
        goalTitle: 'Goal read',
        shared: false,
      },
    ]);
  });

  test('finished goals offer nothing', () => {
    expect(nextGoalSteps([finished])).toEqual([]);
  });
});

describe('a goal card summary', () => {
  test('counts the done camps and names the next one', () => {
    expect(goalSummary(trip)).toEqual({ doneCount: 1, total: 3, next: 'Book flights' });
  });

  test('a finished goal has no next camp', () => {
    expect(goalSummary(finished)).toEqual({ doneCount: 1, total: 1, next: null });
  });
});

test('only goals with a camp left to do can take a new step', () => {
  expect(openGoals([trip, finished])).toEqual([trip]);
});

describe('where a new step can go', () => {
  test('next camp, after each later camp, or last, which is the final choice', () => {
    expect(placementChoices(trip)).toEqual([
      { label: 'Next camp, before “Book flights”', value: 1 },
      { label: 'After “Book flights”', value: 2 },
      { label: 'Last camp, just before the summit', value: 3 },
    ]);
  });

  test('with one camp left, it goes next or last', () => {
    expect(placementChoices(goal('one', [['Start', false]]))).toEqual([
      { label: 'Next camp, before “Start”', value: 0 },
      { label: 'Last camp, just before the summit', value: 1 },
    ]);
  });
});

test('a finished goal can take a new step when it is the one asked for', () => {
  expect(openGoals([trip, finished], 'run')).toEqual([trip, finished]);
});
