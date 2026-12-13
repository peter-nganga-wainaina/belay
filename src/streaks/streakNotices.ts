// Which "streak is safe" note the user has seen, kept on the phone: it's only about not showing
// the same note twice. Screens depend on StreakNoticeStore, never on SecureStore.

import { type LocalDate } from '@/time/localDate';

export interface StreakNoticeStore {
  /** The latest covered day the user said "Got it" to, or null if none (or it can't be read). */
  lastAcknowledged(): Promise<LocalDate | null>;
  acknowledge(day: LocalDate): Promise<void>;
}

const LOCAL_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** A saved day, or null for anything missing or malformed. */
export function parseAcknowledged(saved: string | null): LocalDate | null {
  return saved && LOCAL_DATE.test(saved) ? saved : null;
}
