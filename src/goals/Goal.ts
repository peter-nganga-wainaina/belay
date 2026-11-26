// The app's view of goals and their steps ("camps"). Screens depend on GoalsRepository,
// never on Supabase.

import { type Direction } from './camps';

export type GoalStep = { id: string; title: string; doneAt: Date | null };

export type Goal = {
  id: string;
  title: string;
  shared: boolean;
  /** Seeds the mountain's ridge so the same goal always draws the same mountain. */
  seed: number;
  createdAt: Date;
  /** Set once every step is done. */
  completedAt: Date | null;
  /** Bottom camp first. */
  steps: GoalStep[];
};

export type NewGoal = { title: string; shared: boolean; firstStep: string };

/**
 * The signed-in user's goals. Step changes follow the camp rules in `camps.ts`; a change
 * that breaks them, or touches someone else's goal, fails and changes nothing.
 */
export interface GoalsRepository {
  /** Creates a goal with its first step. Fails if either title is blank. */
  create(goal: NewGoal): Promise<Goal>;
  /** The signed-in user's goals, oldest first. */
  listMine(): Promise<Goal[]>;
  /** Adds a step at `atIndex` (moved up to the current camp if lower), or last if omitted. */
  addStep(goalId: string, title: string, atIndex?: number): Promise<void>;
  moveStep(stepId: string, direction: Direction): Promise<void>;
  removeStep(stepId: string): Promise<void>;
  /** Marks the current camp done. Completing a done step again changes nothing. */
  completeStep(stepId: string): Promise<void>;
}
