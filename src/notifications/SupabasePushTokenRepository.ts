import { type SupabaseClient } from '@supabase/supabase-js';

import { checkPhonePushToken, type PhonePushToken, type PushTokenRepository } from './PushTokens';

/** PushTokenRepository backed by `push_tokens`, written through register_push_token(). */
export class SupabasePushTokenRepository implements PushTokenRepository {
  constructor(private readonly client: SupabaseClient) {}

  async register(phone: PhonePushToken): Promise<void> {
    checkPhonePushToken(phone);
    const { error } = await this.client.rpc('register_push_token', phone);
    if (error) throw new Error(`Could not register this phone: ${error.message}`, { cause: error });
  }

  async unregister(token: string): Promise<void> {
    // Row Level Security limits this to the user's own row.
    const { error } = await this.client.from('push_tokens').delete().eq('token', token);
    if (error) {
      throw new Error(`Could not unregister this phone: ${error.message}`, { cause: error });
    }
  }
}
