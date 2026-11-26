// In-memory task storage for tests. FakeTaskStore plays the database (shared by every user);
// each repository sees it as one signed-in user would under Row Level Security.

import { type NewTask, type Task, type TaskChanges, type TasksRepository } from './Task';

type StoredTask = Task & { ownerId: string };

export class FakeTaskStore {
  readonly rows: StoredTask[] = [];
  private nextId = 1;

  repositoryFor(userId: string): TasksRepository {
    return new FakeTasksRepository(this, userId);
  }

  newId(): string {
    return `task-${this.nextId++}`;
  }
}

class FakeTasksRepository implements TasksRepository {
  constructor(
    private readonly store: FakeTaskStore,
    private readonly userId: string,
  ) {}

  async add({ title, dueDate, shared }: NewTask): Promise<Task> {
    if (title.trim().length === 0) throw new Error('Could not add the task: title is blank');
    const row: StoredTask = {
      id: this.store.newId(),
      ownerId: this.userId,
      title,
      dueDate,
      shared,
      doneAt: null,
      createdAt: new Date(),
    };
    this.store.rows.push(row);
    return toTask(row);
  }

  async listOpenOrDoneSince(doneSince: Date): Promise<Task[]> {
    return this.ownRows()
      .filter((row) => row.doneAt === null || row.doneAt >= doneSince)
      .map(toTask);
  }

  async setDone(taskId: string, isDone: boolean): Promise<Task> {
    const row = this.ownRows().find((candidate) => candidate.id === taskId);
    if (!row) throw new Error('Could not update the task: not found');
    row.doneAt = isDone ? new Date() : null;
    return toTask(row);
  }

  async update(taskId: string, changes: TaskChanges): Promise<Task> {
    const row = this.ownRows().find((candidate) => candidate.id === taskId);
    if (!row) throw new Error('Could not change the task: not found');
    if (changes.title !== undefined && changes.title.trim().length === 0) {
      throw new Error('Could not change the task: title is blank');
    }
    Object.assign(row, changes);
    return toTask(row);
  }

  async remove(taskId: string): Promise<void> {
    const index = this.store.rows.findIndex(
      (row) => row.id === taskId && row.ownerId === this.userId,
    );
    if (index === -1) throw new Error('Could not delete the task: not found');
    this.store.rows.splice(index, 1);
  }

  private ownRows() {
    return this.store.rows.filter((row) => row.ownerId === this.userId);
  }
}

// Copies, so callers can't change stored rows by mutating what they were given.
function toTask({ ownerId: _ownerId, ...task }: StoredTask): Task {
  return { ...task };
}
