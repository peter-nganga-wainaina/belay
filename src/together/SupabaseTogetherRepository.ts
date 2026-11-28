import { type SupabaseClient } from '@supabase/supabase-js';

import { signedInUserId } from '@/lib/signedInUserId';

import {
  ACTIVITY_LIMIT,
  type ActivityEntry,
  type ActivityKind,
  type PartnerAction,
  TogetherError,
  type TogetherErrorKind,
  type TogetherRepository,
  type TogetherSummary,
} from './Together';

type ActivityRow = {
  id: string;
  actor_id: string;
  kind: ActivityKind;
  text: string | null;
  created_at: string;
  reactions: { user_id: string }[];
};

/**
 * TogetherRepository backed by together_summary(), `activity` and `reactions`. Row Level Security
 * shows the user their own entries and their partner's about shared things, and lets only the
 * partner heart an entry.
 */
export class SupabaseTogetherRepository implements TogetherRepository {
  constructor(private readonly client: SupabaseClient) {}

  async getSummary(): Promise<TogetherSummary> {
    const { data, error } = await this.client.rpc('together_summary');
    if (error) throw new Error(`Could not load Together: ${error.message}`, { cause: error });
    return data as TogetherSummary;
  }

  async listActivity(): Promise<ActivityEntry[]> {
    const [me, { data, error }] = await Promise.all([
      signedInUserId(this.client),
      this.client
        .from('activity')
        .select('id, actor_id, kind, text, created_at, reactions (user_id)')
        .order('created_at', { ascending: false })
        .limit(ACTIVITY_LIMIT)
        .returns<ActivityRow[]>(),
    ]);
    if (error) throw new Error(`Could not load activity: ${error.message}`, { cause: error });
    return data.map((row) => ({
      id: row.id,
      by: row.actor_id === me ? 'me' : 'partner',
      kind: row.kind,
      text: row.text,
      at: new Date(row.created_at),
      // Only the partner can heart an entry, so any heart on it is theirs or the user's.
      hearted: row.reactions.length > 0,
    }));
  }

  async setHeart(entryId: string, hearted: boolean): Promise<void> {
    if (hearted) {
      const { error } = await this.client.from('reactions').insert({ activity_id: entryId });
      // Already hearted (a second tap, or another device) is fine.
      if (error && error.code !== '23505') {
        throw new Error(`Could not heart it: ${error.message}`, { cause: error });
      }
      return;
    }
    const { error } = await this.client
      .from('reactions')
      .delete()
      .eq('activity_id', entryId)
      .eq('user_id', await signedInUserId(this.client));
    if (error) throw new Error(`Could not take the heart back: ${error.message}`, { cause: error });
  }

  async send(action: PartnerAction): Promise<void> {
    const { error } = await this.client.rpc('send_partner_action', { action });
    if (!error) return;
    const kind = SEND_ERRORS[error.code];
    if (kind) throw new TogetherError(kind, error.message, { cause: error });
    throw new Error(`Could not send it: ${error.message}`, { cause: error });
  }
}

/** The SQLSTATEs send_partner_action() raises for refusals the user can act on. */
const SEND_ERRORS: Record<string, TogetherErrorKind | undefined> = {
  BL003: 'not_partnered',
  BL004: 'nudge_too_soon',
};
