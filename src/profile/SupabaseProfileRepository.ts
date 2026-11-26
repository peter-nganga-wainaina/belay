import { type SupabaseClient } from '@supabase/supabase-js';

import { type Profile, type ProfileRepository } from './Profile';

type ProfileRow = { name: string; time_zone: string; rest_days_per_week: number };

/** ProfileRepository backed by `profiles`; Row Level Security returns only the user's own. */
export class SupabaseProfileRepository implements ProfileRepository {
  constructor(private readonly client: SupabaseClient) {}

  async getMine(): Promise<Profile> {
    const { data, error } = await this.client
      .from('profiles')
      .select('name, time_zone, rest_days_per_week')
      .single<ProfileRow>();
    if (error) throw new Error(`Could not load your profile: ${error.message}`, { cause: error });
    return { name: data.name, timeZone: data.time_zone, restDaysPerWeek: data.rest_days_per_week };
  }
}
