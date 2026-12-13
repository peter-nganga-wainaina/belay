import { type SupabaseClient } from '@supabase/supabase-js';

import {
  type ClaudeAccess,
  type ClaudeConnection,
  type ClaudeConnectionRepository,
} from './ClaudeConnection';

/**
 * ClaudeConnectionRepository backed by the sign-in server's grants and `claude_access`. Claude
 * is the only app registered with the sign-in server, so any grant is Claude's.
 */
export class SupabaseClaudeConnection implements ClaudeConnectionRepository {
  constructor(private readonly client: SupabaseClient) {}

  async getMine(): Promise<ClaudeConnection> {
    const [clientIds, access] = await Promise.all([
      this.connectedClientIds(),
      this.client.from('claude_access').select('can_change').maybeSingle<{ can_change: boolean }>(),
    ]);
    if (access.error) fail("load Claude's access", access.error);
    return {
      isConnected: clientIds.length > 0,
      access: access.data?.can_change ? 'full' : 'readOnly',
    };
  }

  async setAccess(access: ClaudeAccess): Promise<void> {
    // user_id defaults to the signed-in user, and is the row's key.
    const { error } = await this.client
      .from('claude_access')
      .upsert({ can_change: access === 'full' });
    if (error) fail("change Claude's access", error);
  }

  async disconnect(): Promise<void> {
    // First, so a failure part-way leaves Claude with less access, not more.
    await this.setAccess('readOnly');
    for (const clientId of await this.connectedClientIds()) {
      const { error } = await this.client.auth.oauth.revokeGrant({ clientId });
      if (error) fail('disconnect Claude', error);
    }
  }

  private async connectedClientIds(): Promise<string[]> {
    const { data, error } = await this.client.auth.oauth.listGrants();
    if (error) fail("check Claude's connection", error);
    return data.map((grant) => grant.client.id);
  }
}

function fail(action: string, error: { message: string }): never {
  throw new Error(`Could not ${action}: ${error.message}`, { cause: error });
}
