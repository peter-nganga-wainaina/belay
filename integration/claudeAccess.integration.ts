// What a real Claude token can reach when it calls Supabase directly, going round the connector.

import { createClient, type SupabaseClient } from '@supabase/supabase-js';

import { type Claude, connectClaude } from './claude';
import { localStack, newPartnerClients, newSignedInClient } from './localSupabase';

function directClient(claude: Claude): SupabaseClient {
  const { apiUrl, publishableKey } = localStack();
  return createClient(apiUrl, publishableKey, { accessToken: async () => claude.accessToken });
}

const allowChanges = (user: SupabaseClient, can_change: boolean) =>
  user.from('claude_access').upsert({ can_change });

describe('a Claude token', () => {
  it('reads what the user can see, and nothing their partner has not shared', async () => {
    const [user, partner] = await newPartnerClients();
    await user.from('tasks').insert({ title: 'My private one', shared: false });
    await partner.from('tasks').insert([
      { title: 'Shared with you', shared: true },
      { title: 'Just for me', shared: false },
    ]);

    const { data } = await directClient(await connectClaude(user))
      .from('tasks')
      .select('title');

    expect(data?.map((task) => task.title).sort()).toEqual(['My private one', 'Shared with you']);
  });

  it('changes things only while the user allows it, from the next request', async () => {
    const user = await newSignedInClient();
    const claude = directClient(await connectClaude(user));
    const add = () => claude.from('tasks').insert({ title: 'Call bank' });

    expect((await add()).error?.code).toBe('BL005');
    await allowChanges(user, true);
    expect((await add()).error).toBeNull();
    await allowChanges(user, false);
    expect((await add()).error?.code).toBe('BL005');
    expect((await user.from('tasks').select()).data).toHaveLength(1);
  });

  it('cannot delete, give itself access or go round through GraphQL, even with full access', async () => {
    const user = await newSignedInClient();
    await allowChanges(user, true);
    await user.from('tasks').insert({ title: 'Call bank' });
    const claude = await connectClaude(user);
    const direct = directClient(claude);

    expect((await direct.from('tasks').delete().eq('title', 'Call bank')).error?.code).toBe(
      'BL006',
    );
    expect((await direct.from('claude_access').upsert({ can_change: true })).error?.code).toBe(
      'BL006',
    );
    const graphql = await fetch(`${localStack().apiUrl}/graphql/v1`, {
      method: 'POST',
      headers: {
        apikey: localStack().publishableKey,
        authorization: `Bearer ${claude.accessToken}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({ query: '{ __typename }' }),
    });
    expect(graphql.ok).toBe(false);
    expect((await user.from('tasks').select()).data).toHaveLength(1);
  });

  it('cannot change the account’s password or email', async () => {
    const user = await newSignedInClient();
    await allowChanges(user, true);
    const { accessToken } = await connectClaude(user);
    const change = (body: object) =>
      fetch(`${localStack().apiUrl}/auth/v1/user`, {
        method: 'PUT',
        headers: {
          apikey: localStack().publishableKey,
          authorization: `Bearer ${accessToken}`,
          'content-type': 'application/json',
        },
        body: JSON.stringify(body),
      });

    expect((await change({ password: 'a-new-password-123' })).ok).toBe(false);
    expect((await change({ email: 'someone-else@test.belay' })).ok).toBe(false);
  });

  it('stops working as soon as the user disconnects Claude', async () => {
    const user = await newSignedInClient();
    const claude = await connectClaude(user);
    await claude.call('get_today');

    const { error } = await user.auth.oauth.revokeGrant({ clientId: claude.clientId });
    expect(error).toBeNull();

    await expect(claude.call('get_today')).rejects.toThrow('401');
    expect((await directClient(claude).from('tasks').select()).error?.code).toBe('PT401');
  });
});
