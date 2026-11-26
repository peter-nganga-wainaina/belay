import { type SupabaseClient } from '@supabase/supabase-js';

import { type StreakService, type StreakSummary } from './Streak';

/** StreakService backed by refresh_my_streak(), which keeps the rules in the database. */
export class SupabaseStreakService implements StreakService {
  constructor(private readonly client: SupabaseClient) {}

  async refresh(): Promise<StreakSummary> {
    const { data, error } = await this.client.rpc('refresh_my_streak');
    if (error) throw new Error(`Could not load the streak: ${error.message}`, { cause: error });
    return data as StreakSummary;
  }
}
