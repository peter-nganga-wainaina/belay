// The one-line summaries under each row of the Settings list.

import { type ClaudeConnection } from '@/claude/ClaudeConnection';
import { type NotificationSettings } from '@/notifications/NotificationSettings';
import { type Partnership } from '@/partnership/Partnership';

/** "Reminders on · check-in 20:00", or "Reminders off". */
export function notificationsSummary(settings: NotificationSettings): string {
  return settings.remindersOn
    ? `Reminders on · check-in ${settings.checkInAt.slice(0, 5)}`
    : 'Reminders off';
}

/** "Paired with Sam", "Invite code waiting" or "Not paired yet". */
export function partnerSummary(partnership: Partnership): string {
  switch (partnership.status) {
    case 'none':
      return 'Not paired yet';
    case 'inviting':
      return 'Invite code waiting';
    case 'partnered':
      return `Paired with ${partnership.partner.name}`;
  }
}

/** "Connected · full access", "Connected · read-only" or "Not connected". */
export function claudeSummary({ isConnected, access }: ClaudeConnection): string {
  if (!isConnected) return 'Not connected';
  return access === 'full' ? 'Connected · full access' : 'Connected · read-only';
}
