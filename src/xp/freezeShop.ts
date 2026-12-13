// The words under "Buy a freeze": kind, and always saying what to do next.

import {
  FREEZE_COST,
  type FreezePurchaseStatus,
  MAX_FREEZES_HELD,
  XP_PER_COMPLETION,
  type XpWallet,
} from './Xp';

/** Whether the wallet can buy a freeze now: false when full or short of XP. */
export function canBuyFreeze(wallet: XpWallet): boolean {
  return wallet.freezesHeld < MAX_FREEZES_HELD && wallet.balance >= FREEZE_COST;
}

/** What the shop says, given the wallet and the last purchase's outcome, if any. */
export function freezeShopMessage(wallet: XpWallet, last: FreezePurchaseStatus | null): string {
  const added = last === 'bought' ? 'Freeze added. ' : '';
  if (wallet.freezesHeld >= MAX_FREEZES_HELD) {
    return `${added}You hold the most you can (${MAX_FREEZES_HELD}). Use one before buying more.`;
  }
  if (last === 'bought')
    return `Freeze added. You hold ${wallet.freezesHeld} of ${MAX_FREEZES_HELD}.`;
  if (wallet.balance < FREEZE_COST) {
    return `You need ${FREEZE_COST} XP. Each habit, to-do and camp earns ${XP_PER_COMPLETION}.`;
  }
  return `A freeze saves your streak on a day you miss, once your rest days are used. You can hold ${MAX_FREEZES_HELD}.`;
}
