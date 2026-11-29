import { type TimeOfDay } from '@/time/timeOfDay';

/** Quiet hours in the user's time zone; they may run past midnight (22:00 to 07:00). */
export type QuietHours = { start: TimeOfDay; end: TimeOfDay };

export type NotificationSettings = {
  /** Each habit's daily reminder, and the evening check-in. */
  remindersOn: boolean;
  /** The evening check-in, sent only while habits are still open. */
  checkInAt: TimeOfDay;
  /** No pushes from the partner's side reach the user in these hours. */
  quietHours: QuietHours;
};

export type NotificationSettingsChanges = Partial<NotificationSettings>;

export interface NotificationSettingsRepository {
  /** The signed-in user's settings, made with the defaults at sign-up. */
  getMine(): Promise<NotificationSettings>;
  /**
   * Changes any of the settings and returns them as saved. Refuses a time that isn't 'HH:MM' and
   * quiet hours that start when they end.
   */
  updateMine(changes: NotificationSettingsChanges): Promise<NotificationSettings>;
}
