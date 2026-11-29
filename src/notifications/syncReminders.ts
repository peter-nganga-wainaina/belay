import { type LocalReminders } from './LocalReminders';
import { type Reminder } from './reminderPlan';

/**
 * Makes the phone's waiting reminders match `plan`. Permission is asked for only once there is
 * something to remind, so the question comes with a reason; a "no" is never asked again.
 */
export async function syncReminders(local: LocalReminders, plan: readonly Reminder[]) {
  if (plan.length === 0) {
    await local.replaceAll([]);
    return;
  }
  let permission = await local.permission();
  if (permission === 'undetermined') permission = await local.requestPermission();
  if (permission === 'granted') await local.replaceAll(plan);
}
