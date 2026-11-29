import { SupabasePushTokenRepository } from '@/notifications/SupabasePushTokenRepository';
import { describePushTokensContract } from '@/notifications/testing/pushTokensContract';

import { newAdminClient, newSignedInClient } from './localSupabase';

describePushTokensContract('SupabasePushTokenRepository', {
  newUsers: async () => {
    const [alexClient, samClient] = await Promise.all([newSignedInClient(), newSignedInClient()]);
    const idOf = async (client: typeof alexClient) => (await client.auth.getUser()).data.user!.id;
    const alexId = await idOf(alexClient);
    const admin = newAdminClient();
    return {
      alex: new SupabasePushTokenRepository(alexClient),
      sam: new SupabasePushTokenRepository(samClient),
      ownersOf: async (token) => {
        const { data, error } = await admin
          .from('push_tokens')
          .select('user_id')
          .eq('token', token);
        if (error) throw error;
        return data.map((row) => (row.user_id === alexId ? 'alex' : 'sam'));
      },
    };
  },
});
