// The app's view of to-dos. Screens depend on TasksRepository, never on Supabase directly,
// so tests can use FakeTasksRepository.

import { type LocalDate } from '@/time/localDate';

export type { LocalDate };

export type Task = {
  id: string;
  title: string;
  dueDate: LocalDate | null;
  shared: boolean;
  /** When it was checked off, or null while open. */
  doneAt: Date | null;
  createdAt: Date;
};

export type NewTask = { title: string; dueDate: LocalDate | null; shared: boolean };

/** What an edit can change; fields left out stay as they are. */
export type TaskChanges = Partial<NewTask>;

export interface TasksRepository {
  /** Adds a task owned by the signed-in user. Fails if the title is blank. */
  add(task: NewTask): Promise<Task>;
  /** The signed-in user's open tasks, plus any checked off at or after `doneSince`. */
  listOpenOrDoneSince(doneSince: Date): Promise<Task[]>;
  /**
   * Checks a task off (now) or reopens it. Fails, changing nothing, if the task doesn't
   * exist or belongs to someone else.
   */
  setDone(taskId: string, isDone: boolean): Promise<Task>;
  /**
   * Changes a task's title, due date or sharing. Fails, changing nothing, for a blank title
   * or a task that doesn't exist or belongs to someone else.
   */
  update(taskId: string, changes: TaskChanges): Promise<Task>;
  /** Deletes a task for good. Fails for a task that doesn't exist or belongs to someone else. */
  remove(taskId: string): Promise<void>;
}
