import { type Reminder } from './reminderPlan';

/** Whether the phone lets Belay show notifications; 'unavailable' where it can't (the web). */
export type NotificationPermission = 'granted' | 'denied' | 'undetermined' | 'unavailable';

/** The reminders waiting on this phone. Screens and hooks never call expo-notifications directly. */
export interface LocalReminders {
  permission(): Promise<NotificationPermission>;
  /** Asks the user, the first time; afterwards the phone answers without asking. */
  requestPermission(): Promise<NotificationPermission>;
  /** Cancels every waiting reminder and schedules these instead. */
  replaceAll(reminders: readonly Reminder[]): Promise<void>;
}
