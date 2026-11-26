import { SupabaseProfileRepository } from '@/profile/SupabaseProfileRepository';
import { describeProfileContract } from '@/profile/testing/profileContract';

import { newSignedInClient } from './localSupabase';

describeProfileContract('SupabaseProfileRepository', {
  newUser: async (signUp) => new SupabaseProfileRepository(await newSignedInClient(signUp)),
});
