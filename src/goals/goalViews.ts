// What the screens show about goals, worked out from the stored goals.

import { currentCampIndex } from './camps';
import { type Goal } from './Goal';

export type NextGoalStep = {
  goalId: string;
  stepId: string;
  title: string;
  goalTitle: string;
  shared: boolean;
};

/** Today's "Next goal steps": the current camp of each unfinished goal. */
export function nextGoalSteps(goals: readonly Goal[]): NextGoalStep[] {
  return goals.flatMap((goal) => {
    const step = goal.steps[currentCampIndex(goal.steps)];
    return step
      ? [
          {
            goalId: goal.id,
            stepId: step.id,
            title: step.title,
            goalTitle: goal.title,
            shared: goal.shared,
          },
        ]
      : [];
  });
}

/** For a goal card: "Next: <next> · <doneCount> of <total>", or finished when next is null. */
export function goalSummary(goal: Goal) {
  const doneCount = currentCampIndex(goal.steps);
  return { doneCount, total: goal.steps.length, next: goal.steps[doneCount]?.title ?? null };
}

/**
 * The goals offered for a new step: those with a camp still to do, plus `requestedGoalId`
 * even if finished, since adding a camp to it from its mountain reopens the climb.
 */
export function openGoals(goals: readonly Goal[], requestedGoalId?: string): Goal[] {
  return goals.filter(
    (goal) => goal.id === requestedGoalId || currentCampIndex(goal.steps) < goal.steps.length,
  );
}

/** The places a new step can go, as indexes for `addStep`. The last one is the default. */
export function placementChoices(goal: Goal): { label: string; value: number }[] {
  const current = currentCampIndex(goal.steps);
  const total = goal.steps.length;
  const choices = [];
  if (current < total) {
    choices.push({ label: `Next camp, before “${goal.steps[current]!.title}”`, value: current });
  }
  for (let index = current + 1; index < total; index++) {
    choices.push({ label: `After “${goal.steps[index - 1]!.title}”`, value: index });
  }
  choices.push({ label: 'Last camp, just before the summit', value: total });
  return choices;
}
