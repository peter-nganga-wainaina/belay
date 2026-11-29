import { isTimeOfDay } from '@/time/timeOfDay';

import { type NotificationSettingsChanges } from './NotificationSettings';

/** Throws on the changes the database would refuse, before anything is sent. */
export function checkNotificationSettingsChanges(changes: NotificationSettingsChanges): void {
  const times = [changes.checkInAt, changes.quietHours?.start, changes.quietHours?.end];
  const badTime = times.find((time) => time !== undefined && !isTimeOfDay(time));
  if (badTime !== undefined) throw new Error(`Not a time of day: ${badTime}`);
  if (changes.quietHours && changes.quietHours.start === changes.quietHours.end) {
    throw new Error('Quiet hours need to start and end at different times');
  }
}
