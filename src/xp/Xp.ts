// XP is worked out from what's done: 10 for each habit tick, finished to-do and finished camp.
// It can be spent on streak freezes, so the balance is what's earned less what's spent.

export const XP_PER_COMPLETION = 10;
export const FREEZE_COST = 200;
export const MAX_FREEZES_HELD = 2;

export type XpWallet = {
  /** All XP earned over all time, as getMine() reports it. */
  earned: number;
  /** XP spent on freezes. */
  spent: number;
  /** Earned less spent; never below 0, even if ticks are undone after buying. */
  balance: number;
  /** Freezes bought and not yet used. */
  freezesHeld: number;
};

/** bought, or refused: full holds the most freezes allowed, short lacks the XP. */
export type FreezePurchaseStatus = 'bought' | 'full' | 'short';

export type FreezePurchase = { status: FreezePurchaseStatus; wallet: XpWallet };

export interface XpRepository {
  /** The signed-in user's XP over all time. */
  getMine(): Promise<number>;
  /** The signed-in user's earned, spent and balance XP, and the freezes they hold. */
  getWallet(): Promise<XpWallet>;
  /** Buys one streak freeze for FREEZE_COST if the user has the XP and room to hold it. */
  buyFreeze(): Promise<FreezePurchase>;
}

/** 1240 → "1,240", without relying on the phone's Intl support. */
export function formatXp(xp: number): string {
  return String(Math.round(xp)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}
