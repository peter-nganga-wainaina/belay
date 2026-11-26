import { type SupabaseClient } from '@supabase/supabase-js';

import { type Profile, type ProfileChanges, type ProfileRepository } from './Profile';
import { checkProfileChanges } from './profileRules';

type ProfileRow = { name: string; time_zone: string; rest_days_per_week: number };

const COLUMNS = 'name, time_zone, rest_days_per_week';

const toProfile = (row: ProfileRow): Profile => ({
  name: row.name,
  timeZone: row.time_zone,
  restDaysPerWeek: row.rest_days_per_week,
});

/** ProfileRepository backed by `profiles`; Row Level Security returns only the user's own. */
export class SupabaseProfileRepository implements ProfileRepository {
  constructor(private readonly client: SupabaseClient) {}

  async getMine(): Promise<Profile> {
    const { data, error } = await this.client.from('profiles').select(COLUMNS).single<ProfileRow>();
    if (error) throw new Error(`Could not load your profile: ${error.message}`, { cause: error });
    return toProfile(data);
  }

  async updateMine(changes: ProfileChanges): Promise<Profile> {
    const checked = checkProfileChanges(changes);
    const row: Partial<ProfileRow> = {
      name: checked.name,
      time_zone: checked.timeZone,
      rest_days_per_week: checked.restDaysPerWeek,
    };
    const { data: session } = await this.client.auth.getSession();
    const userId = session.session?.user.id;
    if (!userId) throw new Error('Not signed in');
    // Undefined fields are left out of the request, so unchanged settings stay as they are.
    const { data, error } = await this.client
      .from('profiles')
      .update(row)
      .eq('id', userId)
      .select(COLUMNS)
      .single<ProfileRow>();
    if (error) throw new Error(`Could not save your profile: ${error.message}`, { cause: error });
    return toProfile(data);
  }
}
