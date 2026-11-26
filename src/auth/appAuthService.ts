import { supabase } from '@/lib/supabase';

import { type AuthService } from './AuthService';
import { SupabaseAuthService } from './SupabaseAuthService';

let service: AuthService | undefined;

/** The app's one AuthService. Tests replace this module with a FakeAuthService. */
export function appAuthService(): AuthService {
  service ??= new SupabaseAuthService(supabase);
  return service;
}
