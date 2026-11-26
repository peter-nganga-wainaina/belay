import { type FakeAuthService } from '@/auth/FakeAuthService';
import { type Profile } from '@/profile/Profile';
import { FakeProfileRepository } from '@/profile/FakeProfileRepository';
import { FakeTaskStore } from '@/tasks/FakeTasksRepository';
import { type TasksRepository } from '@/tasks/Task';

import { type AppServices } from '../ServicesContext';

/**
 * Fake services around a FakeAuthService. Tasks belong to whoever is signed in at the time,
 * like Row Level Security, so switching users switches what is visible.
 */
export function fakeServices(
  auth: FakeAuthService,
  profile: Pick<Profile, 'name' | 'timeZone'> = { name: 'Alex', timeZone: 'UTC' },
) {
  const taskStore = new FakeTaskStore();
  const signedInTasks = async (): Promise<TasksRepository> => {
    const session = await auth.getSession();
    if (!session) throw new Error('Not signed in');
    return taskStore.repositoryFor(session.user.id);
  };
  const tasks: TasksRepository = {
    add: async (task) => (await signedInTasks()).add(task),
    listOpenOrDoneSince: async (since) => (await signedInTasks()).listOpenOrDoneSince(since),
    setDone: async (id, isDone) => (await signedInTasks()).setDone(id, isDone),
  };
  const services: AppServices = { auth, profile: new FakeProfileRepository(profile), tasks };
  return { services, taskStore };
}
