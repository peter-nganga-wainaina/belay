import { type SupabaseClient } from '@supabase/supabase-js';

import { type XpRepository } from './Xp';

/** XpRepository backed by my_xp(), which counts everything the user has done. */
export class SupabaseXpRepository implements XpRepository {
  constructor(private readonly client: SupabaseClient) {}

  async getMine(): Promise<number> {
    const { data, error } = await this.client.rpc('my_xp');
    if (error) throw new Error(`Could not load XP: ${error.message}`, { cause: error });
    if (typeof data !== 'number') throw new Error(`my_xp() returned ${JSON.stringify(data)}`);
    return data;
  }
}
