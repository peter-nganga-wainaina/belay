import { type SupabaseClient } from '@supabase/supabase-js';

import { SupabaseTasksRepository } from '@/tasks/SupabaseTasksRepository';
import { SupabaseTogetherRepository } from '@/together/SupabaseTogetherRepository';
import { describeTogetherContract } from '@/together/testing/togetherContract';

import { newSignedInClient } from './localSupabase';

const finishToDo = (client: SupabaseClient) => async (title: string, shared: boolean) => {
  const tasks = new SupabaseTasksRepository(client);
  const task = await tasks.add({ title, dueDate: null, shared });
  await tasks.setDone(task.id, true);
};

describeTogetherContract('SupabaseTogetherRepository', {
  newUser: async (name) => new SupabaseTogetherRepository(await newSignedInClient({ name })),
  newPartners: async () => {
    const alex = await newSignedInClient({ name: 'Alex' });
    const sam = await newSignedInClient({ name: 'Sam' });
    const invite = await alex.rpc('create_invite');
    if (invite.error) throw invite.error;
    const joined = await sam.rpc('join_partnership', { code: invite.data });
    if (joined.error) throw joined.error;
    return {
      mine: new SupabaseTogetherRepository(alex),
      partners: new SupabaseTogetherRepository(sam),
      iFinishToDo: finishToDo(alex),
      partnerFinishesToDo: finishToDo(sam),
    };
  },
});
