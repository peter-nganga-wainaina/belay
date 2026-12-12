// "Send a test reminder" in Settings: one reminder a minute from now, through the same channel
// and alarm as a habit's, so a phone that shows it will show real reminders too.

import { type LocalReminders } from './LocalReminders';
import { type Reminder } from './reminderPlan';

export const TEST_DELAY_MS = 60_000;

export type TestResult = 'sent' | 'blocked' | 'unavailable';

export function testReminder(now: Date): Reminder {
  return {
    id: `test:${now.getTime()}`,
    at: new Date(now.getTime() + TEST_DELAY_MS),
    title: 'Test reminder from Belay',
    body: 'Your habit reminders will look like this.',
  };
}

/** Asks for permission if it hasn't been asked yet; a test that can't be shown isn't sent. */
export async function sendTestReminder(local: LocalReminders, now: Date): Promise<TestResult> {
  let permission = await local.permission();
  if (permission === 'undetermined') permission = await local.requestPermission();
  if (permission === 'unavailable') return 'unavailable';
  if (permission !== 'granted') return 'blocked';
  await local.sendTest(testReminder(now));
  return 'sent';
}
