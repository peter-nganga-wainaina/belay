import { SupabaseTasksRepository } from '@/tasks/SupabaseTasksRepository';
import { describeTasksContract } from '@/tasks/testing/tasksContract';

import { newSignedInClient } from './localSupabase';

describeTasksContract('SupabaseTasksRepository', {
  newUser: async () => new SupabaseTasksRepository(await newSignedInClient()),
});
