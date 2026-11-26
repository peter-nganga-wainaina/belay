// The app's view of to-dos. Screens depend on TasksRepository, never on Supabase directly,
// so tests can use FakeTasksRepository.

/** A calendar day, 'YYYY-MM-DD', in the owner's time zone. */
export type LocalDate = string;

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
}
