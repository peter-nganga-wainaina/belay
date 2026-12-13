// The app's view of the Together tab: both users' cards and their shared activity. Screens depend
// on TogetherRepository, never on Supabase.

/** One user's card: today's daily habits count private ones too, but never name them. */
export type TogetherCard = {
  name: string;
  streak: number;
  /** XP earned less XP spent on streak freezes. Freezes held are never shown to the partner. */
  xp: number;
  habitsDone: number;
  habitsTotal: number;
};

export type TogetherSummary = { me: TogetherCard; partner: TogetherCard | null };

export type ActivityKind =
  'habit_done' | 'all_habits_done' | 'step_done' | 'goal_done' | 'task_done' | 'nudge' | 'cheer';

export type ActivityEntry = {
  id: string;
  by: 'me' | 'partner';
  kind: ActivityKind;
  /** The habit, camp, goal or to-do's title when it happened; null for done days, nudges, cheers. */
  text: string | null;
  at: Date;
  /** On the partner's entries, whether the user hearted it; on the user's, whether the partner did. */
  hearted: boolean;
};

export interface TogetherRepository {
  getSummary(): Promise<TogetherSummary>;
  /** Both users' recent activity about shared things, newest first. */
  listActivity(): Promise<ActivityEntry[]>;
  /** Hearts or un-hearts one of the partner's entries. Fails for the user's own entries. */
  setHeart(entryId: string, hearted: boolean): Promise<void>;
  /**
   * Sends the partner a nudge or a cheer, saved as the user's activity. Refused with
   * `not_partnered`, or `nudge_too_soon` within an hour of the last nudge to the same partner.
   */
  send(action: PartnerAction): Promise<void>;
}

export type PartnerAction = 'nudge' | 'cheer';

export type TogetherErrorKind = 'not_partnered' | 'nudge_too_soon';

export class TogetherError extends Error {
  constructor(
    readonly kind: TogetherErrorKind,
    message: string,
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.name = 'TogetherError';
  }
}

/** The database enforces this too; it is here for the fake. */
export const NUDGE_INTERVAL_MS = 60 * 60 * 1000;

export const ACTIVITY_LIMIT = 30;
