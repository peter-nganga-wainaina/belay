import { type SupabaseClient } from '@supabase/supabase-js';

/**
 * The signed-in user's id, from the session the client already holds (no network call).
 * "Mine" queries filter by it: once paired, Row Level Security also shows the partner's shared
 * rows, so it no longer limits results to the user's own.
 */
export async function signedInUserId(client: SupabaseClient): Promise<string> {
  const { data } = await client.auth.getSession();
  const id = data.session?.user.id;
  if (!id) throw new Error('Not signed in');
  return id;
}
