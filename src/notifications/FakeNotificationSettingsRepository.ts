import {
  type NotificationSettings,
  type NotificationSettingsChanges,
  type NotificationSettingsRepository,
} from './NotificationSettings';
import { checkNotificationSettingsChanges } from './notificationSettingsRules';

/** The same defaults as the database's column defaults. */
export const DEFAULT_NOTIFICATION_SETTINGS: NotificationSettings = {
  remindersOn: true,
  checkInAt: '20:00',
  quietHours: { start: '22:00', end: '07:00' },
};

/** One user's notification settings in memory, with the database's defaults and limits. */
export class FakeNotificationSettingsRepository implements NotificationSettingsRepository {
  private settings = DEFAULT_NOTIFICATION_SETTINGS;

  async getMine(): Promise<NotificationSettings> {
    return structuredClone(this.settings);
  }

  async updateMine(changes: NotificationSettingsChanges): Promise<NotificationSettings> {
    checkNotificationSettingsChanges(changes);
    this.settings = { ...this.settings, ...structuredClone(changes) };
    return structuredClone(this.settings);
  }
}
