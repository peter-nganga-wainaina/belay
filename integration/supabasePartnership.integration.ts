import { SupabasePartnershipRepository } from '@/partnership/SupabasePartnershipRepository';
import { describePartnershipContract } from '@/partnership/testing/partnershipContract';

import { newSignedInClient } from './localSupabase';

describePartnershipContract('SupabasePartnershipRepository', {
  newUser: async (name) => new SupabasePartnershipRepository(await newSignedInClient({ name })),
});
