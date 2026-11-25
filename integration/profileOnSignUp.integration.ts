// Seam test: signing up through Supabase Auth must create the user's profile from the
// details the app sends. This crosses Auth (which writes users as its own database role)
// and the profiles trigger, so only a real sign-up proves it.
import { SupabaseAuthService } from '@/auth/SupabaseAuthService';

import { newClient, readLatestCode } from './localSupabase';

test('signing up creates a profile with the name and time zone sent', async () => {
  const client = newClient();
  const auth = new SupabaseAuthService(client);
  const email = `profile-${Date.now()}@test.belay`;

  await auth.signUp({
    email,
    password: 'correct-horse-battery',
    name: 'Alex',
    timeZone: 'Pacific/Auckland',
  });
  await auth.confirmSignUp(email, await readLatestCode(email));

  const { data, error } = await client
    .from('profiles')
    .select('name, time_zone, rest_days_per_week')
    .single();

  expect(error).toBeNull();
  expect(data).toEqual({ name: 'Alex', time_zone: 'Pacific/Auckland', rest_days_per_week: 1 });
});
