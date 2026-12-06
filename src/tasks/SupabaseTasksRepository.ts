import { type SupabaseClient } from '@supabase/supabase-js';

import { signedInUserId } from '@/lib/signedInUserId';

import { type NewTask, type Task, type TaskChanges, type TasksRepository } from './Task';

export type TaskRow = {
  id: string;
  title: string;
  due_date: string | null;
  shared: boolean;
  done_at: string | null;
  created_at: string;
};

export const TASK_COLUMNS = 'id, title, due_date, shared, done_at, created_at';

/** TasksRepository backed by the `tasks` table. Lists are the signed-in user's own. */
export class SupabaseTasksRepository implements TasksRepository {
  constructor(private readonly client: SupabaseClient) {}

  async add({ title, dueDate, shared }: NewTask): Promise<Task> {
    const { data, error } = await this.client
      .from('tasks')
      .insert({ title, due_date: dueDate, shared })
      .select(TASK_COLUMNS)
      .single<TaskRow>();
    if (error) throw new Error(`Could not add the task: ${error.message}`, { cause: error });
    return toTask(data);
  }

  async listOpenOrDoneSince(doneSince: Date): Promise<Task[]> {
    const { data, error } = await this.client
      .from('tasks')
      .select(TASK_COLUMNS)
      .eq('owner_id', await signedInUserId(this.client))
      .or(`done_at.is.null,done_at.gte.${doneSince.toISOString()}`)
      .returns<TaskRow[]>();
    if (error) throw new Error(`Could not load tasks: ${error.message}`, { cause: error });
    return data.map(toTask);
  }

  async setDone(taskId: string, isDone: boolean): Promise<Task> {
    // The device clock stamps the time; fine for a personal to-do list.
    const { data, error } = await this.client
      .from('tasks')
      .update({ done_at: isDone ? new Date().toISOString() : null })
      .eq('id', taskId)
      .select(TASK_COLUMNS)
      // Row Level Security hides other users' tasks, so updating one matches no rows and
      // .single() turns that into an error instead of a silent no-op.
      .single<TaskRow>();
    if (error) throw new Error(`Could not update the task: ${error.message}`, { cause: error });
    return toTask(data);
  }

  async update(taskId: string, { title, dueDate, shared }: TaskChanges): Promise<Task> {
    const { data, error } = await this.client
      .from('tasks')
      // Undefined fields are left out of the request, so they stay as they are.
      .update({ title, due_date: dueDate, shared })
      .eq('id', taskId)
      .select(TASK_COLUMNS)
      // As in setDone: another user's task matches no rows, which .single() reports.
      .single<TaskRow>();
    if (error) throw new Error(`Could not change the task: ${error.message}`, { cause: error });
    return toTask(data);
  }

  async remove(taskId: string): Promise<void> {
    const { data, error } = await this.client
      .from('tasks')
      .delete()
      .eq('id', taskId)
      .select('id')
      .returns<{ id: string }[]>();
    if (error) throw new Error(`Could not delete the task: ${error.message}`, { cause: error });
    // A delete that matches nothing isn't an error to Postgres, but it is to the caller.
    if (data.length === 0) throw new Error('Could not delete the task: not found');
  }
}

export function toTask(row: TaskRow): Task {
  return {
    id: row.id,
    title: row.title,
    dueDate: row.due_date,
    shared: row.shared,
    doneAt: row.done_at ? new Date(row.done_at) : null,
    createdAt: new Date(row.created_at),
  };
}
