import { type SupabaseClient } from '@supabase/supabase-js';

import { signedInUserId } from '@/lib/signedInUserId';

import { type Direction } from './camps';
import {
  type Goal,
  type GoalChanges,
  type GoalsRepository,
  type NewGoal,
  type PartnerGoals,
} from './Goal';

type GoalRow = {
  id: string;
  title: string;
  shared: boolean;
  seed: number;
  created_at: string;
  completed_at: string | null;
  goal_steps: { id: string; title: string; position: number; done_at: string | null }[];
};

const COLUMNS =
  'id, title, shared, seed, created_at, completed_at, goal_steps (id, title, position, done_at)';

/**
 * GoalsRepository backed by `goals` and `goal_steps`; lists are the signed-in user's own. Steps
 * change only through database functions, which keep the camp rules.
 */
export class SupabaseGoalsRepository implements GoalsRepository {
  constructor(private readonly client: SupabaseClient) {}

  async create({ title, shared, firstStep }: NewGoal): Promise<Goal> {
    const id = await this.call<string>('create_goal', 'create the goal', {
      goal_title: title,
      is_shared: shared,
      first_step_title: firstStep,
    });
    const { data, error } = await this.client
      .from('goals')
      .select(COLUMNS)
      .eq('id', id)
      .single<GoalRow>();
    if (error) throw new Error(`Could not load the new goal: ${error.message}`, { cause: error });
    return toGoal(data);
  }

  async listMine(): Promise<Goal[]> {
    const { data, error } = await this.client
      .from('goals')
      .select(COLUMNS)
      .eq('owner_id', await signedInUserId(this.client))
      .order('created_at')
      .returns<GoalRow[]>();
    if (error) throw new Error(`Could not load goals: ${error.message}`, { cause: error });
    return data.map(toGoal);
  }

  async listPartnerGoals(): Promise<PartnerGoals> {
    // Row Level Security shows another user's goals only to their partner, and only shared ones.
    const [shared, privateCount] = await Promise.all([
      this.client
        .from('goals')
        .select(COLUMNS)
        .neq('owner_id', await signedInUserId(this.client))
        .order('created_at')
        .returns<GoalRow[]>(),
      this.client.rpc('partner_private_goal_count'),
    ]);
    if (shared.error) {
      throw new Error(`Could not load your partner's goals: ${shared.error.message}`, {
        cause: shared.error,
      });
    }
    if (privateCount.error) {
      throw new Error(`Could not count your partner's goals: ${privateCount.error.message}`, {
        cause: privateCount.error,
      });
    }
    return { goals: shared.data.map(toGoal), privateCount: privateCount.data as number };
  }

  async addStep(goalId: string, title: string, atIndex?: number): Promise<void> {
    await this.call('add_goal_step', 'add the step', {
      target_goal_id: goalId,
      step_title: title,
      at_index: atIndex ?? null,
    });
  }

  async moveStep(stepId: string, direction: Direction): Promise<void> {
    await this.call('move_goal_step', 'move the step', {
      target_step_id: stepId,
      direction: direction === 'lower' ? -1 : 1,
    });
  }

  async removeStep(stepId: string): Promise<void> {
    await this.call('remove_goal_step', 'remove the step', { target_step_id: stepId });
  }

  async renameStep(stepId: string, title: string): Promise<void> {
    const { data, error } = await this.client
      .from('goal_steps')
      .update({ title })
      .eq('id', stepId)
      .select('id')
      .returns<{ id: string }[]>();
    if (error) throw new Error(`Could not rename the step: ${error.message}`, { cause: error });
    // RLS hides other users' steps, so renaming one matches no rows rather than erroring.
    if (data.length === 0) throw new Error('Could not rename the step: not found');
  }

  async completeStep(stepId: string): Promise<void> {
    await this.call('complete_goal_step', 'complete the step', { target_step_id: stepId });
  }

  async update(goalId: string, { title, shared }: GoalChanges): Promise<void> {
    const { data, error } = await this.client
      .from('goals')
      // Undefined fields are left out of the request, so they stay as they are.
      .update({ title, shared })
      .eq('id', goalId)
      .select('id')
      .returns<{ id: string }[]>();
    if (error) throw new Error(`Could not change the goal: ${error.message}`, { cause: error });
    // RLS hides other users' goals, so changing one matches no rows rather than erroring.
    if (data.length === 0) throw new Error('Could not change the goal: not found');
  }

  async remove(goalId: string): Promise<void> {
    // The camps go with it: goal_steps cascade on delete.
    const { data, error } = await this.client
      .from('goals')
      .delete()
      .eq('id', goalId)
      .select('id')
      .returns<{ id: string }[]>();
    if (error) throw new Error(`Could not delete the goal: ${error.message}`, { cause: error });
    if (data.length === 0) throw new Error('Could not delete the goal: not found');
  }

  private async call<T = void>(fn: string, action: string, args: object): Promise<T> {
    const { data, error } = await this.client.rpc(fn, args);
    if (error) throw new Error(`Could not ${action}: ${error.message}`, { cause: error });
    return data as T;
  }
}

function toGoal(row: GoalRow): Goal {
  return {
    id: row.id,
    title: row.title,
    shared: row.shared,
    seed: row.seed,
    createdAt: new Date(row.created_at),
    completedAt: row.completed_at ? new Date(row.completed_at) : null,
    steps: [...row.goal_steps]
      .sort((a, b) => a.position - b.position)
      .map((step) => ({
        id: step.id,
        title: step.title,
        doneAt: step.done_at ? new Date(step.done_at) : null,
      })),
  };
}
