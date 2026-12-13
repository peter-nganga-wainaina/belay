// Plays the streak_freezes table, shared by every user: bought by FakeXpRepository, used and
// refunded by FakeRestDayStore.

import { type LocalDate } from '@/time/localDate';

export type StoredFreeze = {
  id: string;
  userId: string;
  boughtAt: Date;
  xpCost: number;
  /** The day it covered; null while it's held. */
  usedOn: LocalDate | null;
};

export class FakeFreezeStore {
  readonly freezes: StoredFreeze[] = [];
  private nextId = 1;

  /** The user's freezes, oldest first. */
  listFor(userId: string): StoredFreeze[] {
    return this.freezes.filter((freeze) => freeze.userId === userId);
  }

  add(userId: string, xpCost: number, boughtAt: Date = new Date()): StoredFreeze {
    const freeze = { id: `freeze-${this.nextId++}`, userId, boughtAt, xpCost, usedOn: null };
    this.freezes.push(freeze);
    return freeze;
  }
}
