import { SupabaseGoalsRepository } from '@/goals/SupabaseGoalsRepository';
import { SupabaseHabitsRepository } from '@/habits/SupabaseHabitsRepository';
import { SupabaseTasksRepository } from '@/tasks/SupabaseTasksRepository';
import { SupabaseXpRepository } from '@/xp/SupabaseXpRepository';
import { describeXpContract } from '@/xp/testing/xpContract';

import { newSignedInClient } from './localSupabase';

describeXpContract('SupabaseXpRepository', {
  newUser: async () => {
    const client = await newSignedInClient({ timeZone: 'UTC' });
    return {
      habits: new SupabaseHabitsRepository(client),
      tasks: new SupabaseTasksRepository(client),
      goals: new SupabaseGoalsRepository(client),
      xp: new SupabaseXpRepository(client),
    };
  },
});
