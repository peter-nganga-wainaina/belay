import { SupabaseHabitsRepository } from '@/habits/SupabaseHabitsRepository';
import { describeHabitsContract } from '@/habits/testing/habitsContract';

import { newSignedInClient } from './localSupabase';

describeHabitsContract('SupabaseHabitsRepository', {
  newUser: async () => new SupabaseHabitsRepository(await newSignedInClient({ timeZone: 'UTC' })),
});
