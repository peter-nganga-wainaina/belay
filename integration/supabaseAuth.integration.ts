import { SupabaseAuthService } from '@/auth/SupabaseAuthService';
import { describeAuthContract } from '@/auth/testing/authContract';

import { newClient, readLatestCode } from './localSupabase';

describeAuthContract('SupabaseAuthService', {
  createService: () => new SupabaseAuthService(newClient()),
  readLatestCode,
  // supabase/config.jsonc sets auth.email.max_frequency to 1s locally.
  waitForEmailCooldown: () => new Promise((resolve) => setTimeout(resolve, 1100)),
});
