import { type TimeOfDay } from '@/time/timeOfDay';

import { type QuietHours } from './NotificationSettings';

/** Whether `time` falls in quiet hours: from their start, up to but not including their end. */
export function isInQuietHours(time: TimeOfDay, { start, end }: QuietHours): boolean {
  // 'HH:MM' strings sort as times do.
  return start < end ? time >= start && time < end : time >= start || time < end;
}

/** "22:00–07:00". */
export const quietHoursLabel = ({ start, end }: QuietHours) => `${start}–${end}`;
