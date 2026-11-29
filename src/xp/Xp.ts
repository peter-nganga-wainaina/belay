// XP is worked out from what's done: 10 for each habit tick, finished to-do and finished camp.

export const XP_PER_COMPLETION = 10;

export interface XpRepository {
  /** The signed-in user's XP over all time. */
  getMine(): Promise<number>;
}
