import { type Goal } from '@/goals/Goal';

import { finishesTheDay, finishesTheGoal } from '../milestones';

const habit = (id: string, isDone: boolean) => ({ id, isDone });

describe('finishesTheDay', () => {
  test('ticking the last open daily habit finishes the day', () => {
    const daily = [habit('read', true), habit('stretch', false)];

    expect(finishesTheDay(daily, 'stretch')).toBe(true);
  });

  test('ticking one while another is still open does not', () => {
    const daily = [habit('read', false), habit('stretch', false)];

    expect(finishesTheDay(daily, 'stretch')).toBe(false);
  });

  test('a habit already done does not finish it again', () => {
    expect(finishesTheDay([habit('read', true)], 'read')).toBe(false);
  });

  test('a habit that is not a daily one does not finish it', () => {
    expect(finishesTheDay([habit('read', true)], 'swim')).toBe(false);
  });
});

const goal = (doneSteps: boolean[]): Goal => ({
  id: 'trip',
  title: 'Plan the trip',
  shared: true,
  seed: 1,
  createdAt: new Date('2026-01-01T00:00:00Z'),
  completedAt: null,
  steps: doneSteps.map((isDone, i) => ({
    id: `step-${i}`,
    title: `Step ${i}`,
    doneAt: isDone ? new Date('2026-01-02T00:00:00Z') : null,
  })),
});

describe('finishesTheGoal', () => {
  test('finishing the last camp reaches the summit', () => {
    expect(finishesTheGoal(goal([true, false]), 'step-1')).toBe(true);
  });

  test('a goal of one camp is finished by it', () => {
    expect(finishesTheGoal(goal([false]), 'step-0')).toBe(true);
  });

  test('a camp with others still to climb does not', () => {
    expect(finishesTheGoal(goal([false, false]), 'step-0')).toBe(false);
  });

  test('a camp already done does not finish it again', () => {
    expect(finishesTheGoal(goal([true, true]), 'step-1')).toBe(false);
  });

  test('a camp from another goal does not', () => {
    expect(finishesTheGoal(goal([true, false]), 'elsewhere')).toBe(false);
  });
});
