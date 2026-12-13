import { type SupabaseClient } from '@supabase/supabase-js';

import { type FreezePurchase, type XpRepository, type XpWallet } from './Xp';

/**
 * XpRepository backed by my_xp(), my_xp_wallet() and buy_streak_freeze(). Freezes are only
 * written by those functions, which check the price and the limit.
 */
export class SupabaseXpRepository implements XpRepository {
  constructor(private readonly client: SupabaseClient) {}

  async getMine(): Promise<number> {
    const { data, error } = await this.client.rpc('my_xp');
    if (error) throw new Error(`Could not load XP: ${error.message}`, { cause: error });
    if (typeof data !== 'number') throw new Error(`my_xp() returned ${JSON.stringify(data)}`);
    return data;
  }

  async getWallet(): Promise<XpWallet> {
    const { data, error } = await this.client.rpc('my_xp_wallet');
    if (error) throw new Error(`Could not load XP: ${error.message}`, { cause: error });
    return data as XpWallet;
  }

  async buyFreeze(): Promise<FreezePurchase> {
    const { data, error } = await this.client.rpc('buy_streak_freeze');
    if (error) throw new Error(`Could not buy a freeze: ${error.message}`, { cause: error });
    return data as FreezePurchase;
  }
}
