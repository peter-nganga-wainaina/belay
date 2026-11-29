import { type SupabaseClient } from '@supabase/supabase-js';

import { signedInUserId } from '@/lib/signedInUserId';

import {
  type NotificationSettings,
  type NotificationSettingsChanges,
  type NotificationSettingsRepository,
} from './NotificationSettings';
import { checkNotificationSettingsChanges } from './notificationSettingsRules';

type SettingsRow = {
  reminders_on: boolean;
  check_in_at: string;
  quiet_start: string;
  quiet_end: string;
};

const COLUMNS = 'reminders_on, check_in_at, quiet_start, quiet_end';

// Postgres returns times as 'HH:MM:SS'.
const toSettings = (row: SettingsRow): NotificationSettings => ({
  remindersOn: row.reminders_on,
  checkInAt: row.check_in_at.slice(0, 5),
  quietHours: { start: row.quiet_start.slice(0, 5), end: row.quiet_end.slice(0, 5) },
});

/** NotificationSettingsRepository backed by `notification_settings`, one row per user. */
export class SupabaseNotificationSettingsRepository implements NotificationSettingsRepository {
  constructor(private readonly client: SupabaseClient) {}

  async getMine(): Promise<NotificationSettings> {
    const { data, error } = await this.client
      .from('notification_settings')
      .select(COLUMNS)
      .eq('user_id', await signedInUserId(this.client))
      .single<SettingsRow>();
    if (error) {
      throw new Error(`Could not load your notification settings: ${error.message}`, {
        cause: error,
      });
    }
    return toSettings(data);
  }

  async updateMine(changes: NotificationSettingsChanges): Promise<NotificationSettings> {
    checkNotificationSettingsChanges(changes);
    // Undefined fields are left out of the request, so unchanged settings stay as they are.
    const row: Partial<SettingsRow> = {
      reminders_on: changes.remindersOn,
      check_in_at: changes.checkInAt,
      quiet_start: changes.quietHours?.start,
      quiet_end: changes.quietHours?.end,
    };
    const { data, error } = await this.client
      .from('notification_settings')
      .update(row)
      .eq('user_id', await signedInUserId(this.client))
      .select(COLUMNS)
      .single<SettingsRow>();
    if (error) {
      throw new Error(`Could not save your notification settings: ${error.message}`, {
        cause: error,
      });
    }
    return toSettings(data);
  }
}
