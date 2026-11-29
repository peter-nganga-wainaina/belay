// What this phone needs to get pushes from the partner, and to stop getting anything once the
// user signs out.

import { type LocalReminders } from './LocalReminders';
import { type PushTokenRepository, type PushTokenSource } from './PushTokens';

export type ThisPhone = {
  /** The phone's notifications; the same permission covers reminders and pushes. */
  notifications: LocalReminders;
  pushToken: PushTokenSource;
  pushTokens: PushTokenRepository;
};

/**
 * Registers the phone for pushes. Pushes only come from a partner, so without one the user isn't
 * asked for permission (reminders ask for themselves).
 */
export async function registerThisPhone(
  phone: ThisPhone,
  { isPartnered }: { isPartnered: boolean },
) {
  if (!isPartnered) return;
  let permission = await phone.notifications.permission();
  if (permission === 'undetermined') permission = await phone.notifications.requestPermission();
  if (permission !== 'granted') return;
  const token = await phone.pushToken.current();
  if (token) await phone.pushTokens.register(token);
}

/** Stops pushes to this phone and cancels its waiting reminders. Called before signing out. */
export async function forgetThisPhone(phone: ThisPhone) {
  await phone.notifications.replaceAll([]);
  if ((await phone.notifications.permission()) !== 'granted') return;
  const token = await phone.pushToken.current();
  if (token) await phone.pushTokens.unregister(token.token);
}
