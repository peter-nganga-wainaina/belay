import { type SupabaseClient } from '@supabase/supabase-js';

import { type NewTask, type Task, type TasksRepository } from './Task';

type TaskRow = {
  id: string;
  title: string;
  due_date: string | null;
  shared: boolean;
  done_at: string | null;
  created_at: string;
};

const COLUMNS = 'id, title, due_date, shared, done_at, created_at';

/** TasksRepository backed by the `tasks` table; Row Level Security limits it to the owner. */
export class SupabaseTasksRepository implements TasksRepository {
  constructor(private readonly client: SupabaseClient) {}

  async add({ title, dueDate, shared }: NewTask): Promise<Task> {
    const { data, error } = await this.client
      .from('tasks')
      .insert({ title, due_date: dueDate, shared })
      .select(COLUMNS)
      .single<TaskRow>();
    if (error) throw new Error(`Could not add the task: ${error.message}`, { cause: error });
    return toTask(data);
  }

  async listOpenOrDoneSince(doneSince: Date): Promise<Task[]> {
    const { data, error } = await this.client
      .from('tasks')
      .select(COLUMNS)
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
      .select(COLUMNS)
      // Row Level Security hides other users' tasks, so updating one matches no rows and
      // .single() turns that into an error instead of a silent no-op.
      .single<TaskRow>();
    if (error) throw new Error(`Could not update the task: ${error.message}`, { cause: error });
    return toTask(data);
  }
}

function toTask(row: TaskRow): Task {
  return {
    id: row.id,
    title: row.title,
    dueDate: row.due_date,
    shared: row.shared,
    doneAt: row.done_at ? new Date(row.done_at) : null,
    createdAt: new Date(row.created_at),
  };
}
