// The app's view of streaks. Screens depend on StreakService, never on Supabase.

import { type LocalDate } from '@/time/localDate';

/** done, rest (a rest day covered it), missed, none (no habits yet), open (today, not done). */
export type DayState = 'done' | 'rest' | 'missed' | 'none' | 'open';

export type StreakDay = { day: LocalDate; state: DayState };

export type StreakSummary = {
  streak: number;
  restDaysLeft: number;
  /** The last 7 days, ending today in the user's time zone. */
  days: StreakDay[];
};

export interface StreakService {
  /** Uses rest days on missed days where the rules allow, then reports the streak. */
  refresh(): Promise<StreakSummary>;
}
