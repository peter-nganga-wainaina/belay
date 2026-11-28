import { SupabaseGoalsRepository } from '@/goals/SupabaseGoalsRepository';
import { describeGoalsContract } from '@/goals/testing/goalsContract';

import { newPartnerClients, newSignedInClient } from './localSupabase';

describeGoalsContract('SupabaseGoalsRepository', {
  newUser: async () => new SupabaseGoalsRepository(await newSignedInClient()),
  newPartners: async () => {
    const [a, b] = await newPartnerClients();
    return [new SupabaseGoalsRepository(a), new SupabaseGoalsRepository(b)];
  },
});
