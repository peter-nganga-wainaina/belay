// The partner's day as the Together tab shows it: the habits and to-dos they share, read-only.
// Screens depend on PartnerDayRepository, never on Supabase.

import { type Habit, type HabitLog } from '@/habits/Habit';
import { type Task } from '@/tasks/Task';

export type PartnerDay = {
  name: string;
  /** The partner's own time zone, which decides what their "today" is. */
  timeZone: string;
  /** Their shared habits that aren't archived. */
  habits: Habit[];
  /** Logs of those habits from the Monday of their week on, for weekly progress. */
  logs: HabitLog[];
  /** Their shared to-dos still open, plus those checked off since their midnight. */
  tasks: Task[];
};

export interface PartnerDayRepository {
  /** The partner's shared day as it stands at `now`, or null without a partner. */
  load(now: Date): Promise<PartnerDay | null>;
}
