// The app's view of streaks. Screens depend on StreakService, never on Supabase.

import { type LocalDate } from '@/time/localDate';

/** done, rest (a rest day covered it), missed, none (no habits yet), open (today, not done). */
export type DayState = 'done' | 'rest' | 'missed' | 'none' | 'open';

/** What covered a rest-state day: a free weekly rest day or a streak freeze bought with XP. */
export type CoveredBy = 'restDay' | 'freeze';

/** Rest days say what covered them; the state stays 'rest' so older apps still read it. */
export type StreakDay = { day: LocalDate; state: DayState; coveredBy?: CoveredBy };

export type StreakSummary = {
  streak: number;
  restDaysLeft: number;
  /** The last 7 days, ending today in the user's time zone. */
  days: StreakDay[];
};

export interface StreakService {
  /** Covers missed days with rest days, then held freezes, where the rules allow; reports the streak. */
  refresh(): Promise<StreakSummary>;
}
