// In-memory goal storage for tests. FakeGoalStore plays the database (shared by every
// user); each repository sees it as one signed-in user would under Row Level Security, and
// step changes follow the same camp rules the database functions keep.

import { canComplete, canMove, canRemove, type Direction, placementIndex } from './camps';
import {
  type Goal,
  type GoalChanges,
  type GoalsRepository,
  type GoalStep,
  type NewGoal,
  type PartnerGoals,
} from './Goal';

type StoredGoal = Goal & { ownerId: string };

export class FakeGoalStore {
  readonly goals: StoredGoal[] = [];
  private nextId = 1;

  /** `partnerOf` plays the partnerships table: whose shared goals each user may read. */
  constructor(readonly partnerOf: (userId: string) => string | null = () => null) {}

  repositoryFor(userId: string): GoalsRepository {
    return new FakeGoalsRepository(this, userId);
  }

  newId(kind: 'goal' | 'step'): string {
    return `${kind}-${this.nextId++}`;
  }
}

class FakeGoalsRepository implements GoalsRepository {
  constructor(
    private readonly store: FakeGoalStore,
    private readonly userId: string,
  ) {}

  async create({ title, shared, firstStep }: NewGoal): Promise<Goal> {
    ensureTitled(title);
    ensureTitled(firstStep);
    const goal: StoredGoal = {
      id: this.store.newId('goal'),
      ownerId: this.userId,
      title,
      shared,
      seed: Math.floor(Math.random() * 2 ** 31),
      createdAt: new Date(),
      completedAt: null,
      steps: [this.newStep(firstStep)],
    };
    this.store.goals.push(goal);
    return toGoal(goal);
  }

  async listMine(): Promise<Goal[]> {
    return this.ownGoals().map(toGoal);
  }

  async listPartnerGoals(): Promise<PartnerGoals> {
    const partnerId = this.store.partnerOf(this.userId);
    const theirs = this.store.goals.filter((goal) => partnerId && goal.ownerId === partnerId);
    return {
      goals: theirs.filter((goal) => goal.shared).map(toGoal),
      privateCount: theirs.filter((goal) => !goal.shared).length,
    };
  }

  async addStep(goalId: string, title: string, atIndex?: number): Promise<void> {
    ensureTitled(title);
    const goal = this.ownGoals().find((g) => g.id === goalId);
    if (!goal) throw new Error('Could not add the step: goal not found');
    goal.steps.splice(placementIndex(goal.steps, atIndex), 0, this.newStep(title));
    updateCompletion(goal);
  }

  async moveStep(stepId: string, direction: Direction): Promise<void> {
    const { goal, index } = this.findStep(stepId);
    if (!canMove(goal.steps, index, direction)) throw new Error('Could not move the step');
    const target = index + (direction === 'lower' ? -1 : 1);
    [goal.steps[index], goal.steps[target]] = [goal.steps[target]!, goal.steps[index]!];
  }

  async removeStep(stepId: string): Promise<void> {
    const { goal, index } = this.findStep(stepId);
    if (!canRemove(goal.steps, index)) throw new Error('Could not remove the step');
    goal.steps.splice(index, 1);
    updateCompletion(goal);
  }

  async renameStep(stepId: string, title: string): Promise<void> {
    ensureTitled(title);
    const { goal, index } = this.findStep(stepId);
    goal.steps[index]!.title = title;
  }

  async completeStep(stepId: string): Promise<void> {
    const { goal, index } = this.findStep(stepId);
    const step = goal.steps[index]!;
    if (step.doneAt !== null) return;
    if (!canComplete(goal.steps, index)) throw new Error('Could not complete the step');
    step.doneAt = new Date();
    updateCompletion(goal);
  }

  async update(goalId: string, changes: GoalChanges): Promise<void> {
    if (changes.title !== undefined) ensureTitled(changes.title);
    const goal = this.ownGoals().find((g) => g.id === goalId);
    if (!goal) throw new Error('Could not change the goal: not found');
    Object.assign(goal, changes);
  }

  async remove(goalId: string): Promise<void> {
    const index = this.store.goals.findIndex(
      (goal) => goal.id === goalId && goal.ownerId === this.userId,
    );
    if (index === -1) throw new Error('Could not delete the goal: not found');
    this.store.goals.splice(index, 1);
  }

  private newStep(title: string): GoalStep {
    return { id: this.store.newId('step'), title, doneAt: null };
  }

  private findStep(stepId: string) {
    for (const goal of this.ownGoals()) {
      const index = goal.steps.findIndex((step) => step.id === stepId);
      if (index >= 0) return { goal, index };
    }
    throw new Error('Could not change the step: not found');
  }

  private ownGoals() {
    return this.store.goals.filter((goal) => goal.ownerId === this.userId);
  }
}

function ensureTitled(title: string) {
  if (title.trim().length === 0) throw new Error('Could not save: title is blank');
}

function updateCompletion(goal: StoredGoal) {
  const allDone = goal.steps.every((step) => step.doneAt !== null);
  goal.completedAt = allDone ? (goal.completedAt ?? new Date()) : null;
}

function toGoal({ ownerId: _ownerId, steps, ...goal }: StoredGoal): Goal {
  return { ...goal, steps: steps.map((step) => ({ ...step })) };
}
