import {
  AndroidImportance,
  cancelAllScheduledNotificationsAsync,
  deleteNotificationChannelAsync,
  getPermissionsAsync,
  type NotificationPermissionsStatus,
  type PermissionStatus,
  requestPermissionsAsync,
  scheduleNotificationAsync,
  SchedulableTriggerInputTypes,
  setNotificationChannelAsync,
  setNotificationHandler,
} from 'expo-notifications';
import { Platform } from 'react-native';

import { type LocalReminders, type NotificationPermission } from './LocalReminders';
import { type Reminder } from './reminderPlan';

// High importance, so reminders pop up on screen. Android won't let an app raise the importance
// of a category it has already made, so reminders moved here from the Default-importance
// 'reminders' category, which is removed.
export const ANDROID_CHANNEL = 'habit-reminders';
const OLD_ANDROID_CHANNEL = 'reminders';

function toPermission({ status }: NotificationPermissionsStatus) {
  const permissions: Record<PermissionStatus, NotificationPermission> = {
    granted: 'granted',
    denied: 'denied',
    undetermined: 'undetermined',
  };
  return permissions[status];
}

/** LocalReminders on a phone, through expo-notifications. Delivery itself is checked on a phone. */
export class ExpoLocalReminders implements LocalReminders {
  // Replacing is cancel-then-schedule; running two at once could leave a mix of both plans.
  private replacing: Promise<void> = Promise.resolve();
  private channelReady: Promise<unknown> | undefined;
  // Tests sent from Settings. Replacing the plan cancels everything, so ones still to come are
  // scheduled again with it.
  private tests: Reminder[] = [];

  async permission(): Promise<NotificationPermission> {
    return toPermission(await getPermissionsAsync());
  }

  async requestPermission(): Promise<NotificationPermission> {
    return toPermission(await requestPermissionsAsync());
  }

  replaceAll(reminders: readonly Reminder[]): Promise<void> {
    this.replacing = this.replacing.catch(() => undefined).then(() => this.replace(reminders));
    return this.replacing;
  }

  sendTest(reminder: Reminder): Promise<void> {
    this.replacing = this.replacing
      .catch(() => undefined)
      .then(async () => {
        await this.ensureChannel();
        await schedule(reminder);
        this.tests.push(reminder);
      });
    return this.replacing;
  }

  private async replace(reminders: readonly Reminder[]) {
    await this.ensureChannel();
    await cancelAllScheduledNotificationsAsync();
    const now = new Date();
    this.tests = this.tests.filter((test) => test.at > now);
    for (const reminder of [...reminders, ...this.tests]) await schedule(reminder);
  }

  /** Android groups notifications into channels the user can tune; reminders get their own. */
  private ensureChannel() {
    if (Platform.OS !== 'android') return Promise.resolve();
    this.channelReady ??= setNotificationChannelAsync(ANDROID_CHANNEL, {
      name: 'Habit reminders',
      description: 'A reminder at each habit’s time, and the evening check-in',
      importance: AndroidImportance.HIGH,
    }).then(() => deleteNotificationChannelAsync(OLD_ANDROID_CHANNEL));
    return this.channelReady;
  }
}

function schedule(reminder: Reminder) {
  return scheduleNotificationAsync({
    identifier: reminder.id,
    content: { title: reminder.title, body: reminder.body, data: { url: '/' } },
    trigger: {
      type: SchedulableTriggerInputTypes.DATE,
      date: reminder.at,
      channelId: ANDROID_CHANNEL,
      // Android: exact, since the app declares the exact-alarm permissions (app.json). If a
      // phone ever refuses them, Android fires it roughly instead, which can be much later.
      // 'alarmClock' would be exact too but puts an alarm icon in the status bar.
      delivery: 'bestEffort',
    },
  });
}

/**
 * Shows notifications that arrive while Belay is open as a banner, quietly. Without a handler,
 * expo-notifications drops them while the app is in front.
 */
export function showNotificationsWhileOpen() {
  setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

/** The web preview can't schedule notifications. */
export class UnavailableLocalReminders implements LocalReminders {
  async permission(): Promise<NotificationPermission> {
    return 'unavailable';
  }

  async requestPermission(): Promise<NotificationPermission> {
    return 'unavailable';
  }

  async replaceAll(): Promise<void> {}

  async sendTest(): Promise<void> {}
}
