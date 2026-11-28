import { type SupabaseClient } from '@supabase/supabase-js';

import { type LiveUpdates } from './LiveUpdates';

/** The tables whose changes the app shows; each is in the supabase_realtime publication. */
const LIVE_TABLES = [
  'activity',
  'reactions',
  'goals',
  'goal_steps',
  'habits',
  'habit_logs',
  'tasks',
  'partnerships',
  'profiles',
] as const;

type SystemMessage = { extension?: string; status?: string; message?: string };

/**
 * LiveUpdates over Supabase Realtime's Postgres changes. Realtime checks each change against the
 * listening user's Row Level Security, so only changes they may read arrive. The payload isn't
 * used: any change is a signal to refetch.
 */
export class SupabaseLiveUpdates implements LiveUpdates {
  private channels = 0;

  constructor(private readonly client: SupabaseClient) {}

  subscribe(onChange: () => void): () => void {
    // A unique name per subscription: supabase-js reuses a channel with the same name.
    const channel = this.client.channel(`live-${++this.channels}-${Date.now()}`);
    for (const table of LIVE_TABLES) {
      channel.on('postgres_changes', { event: '*', schema: 'public', table }, () => onChange());
    }
    // "Subscribed to PostgreSQL" comes once changes are actually flowing, which on a cold server
    // is seconds after the channel itself reports SUBSCRIBED. It comes again after a reconnect.
    channel.on('system', {}, (message: SystemMessage) => {
      if (message.extension !== 'postgres_changes') return;
      if (message.status === 'ok') onChange();
      else console.error('Live updates could not start:', message.message);
    });
    channel.subscribe((status, error) => {
      // supabase-js retries on its own; record why, so a silent stall can be diagnosed.
      if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        console.warn(`Live updates ${status}; retrying.`, error);
      }
    });
    return () => {
      void this.client.removeChannel(channel);
    };
  }
}
