// The two big moments: the day's last daily habit, and a goal's last camp.

import { type Goal } from '@/goals/Goal';

/** Whether ticking `habitId` now leaves every one of the day's daily habits done. */
export function finishesTheDay(
  dailyHabits: readonly { id: string; isDone: boolean }[],
  habitId: string,
): boolean {
  const ticked = dailyHabits.find((habit) => habit.id === habitId);
  if (!ticked || ticked.isDone) return false;
  return dailyHabits.every((habit) => habit.id === habitId || habit.isDone);
}

/** Whether finishing `stepId` now leaves every camp on the goal done. */
export function finishesTheGoal(goal: Pick<Goal, 'steps'>, stepId: string): boolean {
  const step = goal.steps.find((candidate) => candidate.id === stepId);
  if (!step || step.doneAt !== null) return false;
  return goal.steps.every((candidate) => candidate.id === stepId || candidate.doneAt !== null);
}
