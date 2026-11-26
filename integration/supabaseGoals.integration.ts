import { SupabaseGoalsRepository } from '@/goals/SupabaseGoalsRepository';
import { describeGoalsContract } from '@/goals/testing/goalsContract';

import { newSignedInClient } from './localSupabase';

describeGoalsContract('SupabaseGoalsRepository', {
  newUser: async () => new SupabaseGoalsRepository(await newSignedInClient()),
});
