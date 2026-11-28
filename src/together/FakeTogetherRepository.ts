// In-memory Together data for tests. FakeTogetherStore plays the activity and reactions tables;
// tests call record() where the database's triggers would write an entry (shared things only).
// Each repository acts as one signed-in user: it sees its own and its partner's entries, and may
// heart only the partner's.

import {
  ACTIVITY_LIMIT,
  type ActivityEntry,
  type ActivityKind,
  NUDGE_INTERVAL_MS,
  type PartnerAction,
  type TogetherCard,
  TogetherError,
  type TogetherRepository,
  type TogetherSummary,
} from './Together';

type StoredEntry = {
  id: string;
  actorId: string;
  kind: ActivityKind;
  text: string | null;
  /** For nudges and cheers: who it was sent to. */
  to: string | null;
  at: Date;
  heartedBy: Set<string>;
};

type Wiring = {
  /** Plays the partnerships table. */
  partnerOf: (userId: string) => string | null;
  /** Each user's card, worked out from the other fakes (profile, habits, streak). */
  cardFor: (userId: string) => Promise<TogetherCard>;
  /** The clock for entry times and the nudge limit; defaults to the real one. */
  now?: () => Date;
};

export class FakeTogetherStore {
  readonly entries: StoredEntry[] = [];
  private recorded = 0;

  constructor(readonly wiring: Wiring) {}

  repositoryFor(userId: string): TogetherRepository {
    return new FakeTogetherRepository(this, userId);
  }

  /**
   * What a database trigger would record. Entries are timed by the clock, but each at least a
   * millisecond after the last, so the feed's order is the order they were recorded in.
   */
  record(entry: { actorId: string; kind: ActivityKind; text?: string | null; to?: string }): void {
    const last = this.entries.at(-1)?.at.getTime() ?? 0;
    this.recorded += 1;
    this.entries.push({
      id: `activity-${this.recorded}`,
      actorId: entry.actorId,
      kind: entry.kind,
      text: entry.text ?? null,
      to: entry.to ?? null,
      at: new Date(Math.max(this.now().getTime(), last + 1)),
      heartedBy: new Set(),
    });
  }

  now(): Date {
    return this.wiring.now?.() ?? new Date();
  }
}

class FakeTogetherRepository implements TogetherRepository {
  constructor(
    private readonly store: FakeTogetherStore,
    private readonly userId: string,
  ) {}

  async getSummary(): Promise<TogetherSummary> {
    const partnerId = this.store.wiring.partnerOf(this.userId);
    return {
      me: await this.store.wiring.cardFor(this.userId),
      partner: partnerId ? await this.store.wiring.cardFor(partnerId) : null,
    };
  }

  async listActivity(): Promise<ActivityEntry[]> {
    const partnerId = this.store.wiring.partnerOf(this.userId);
    return this.store.entries
      .filter(
        (entry) =>
          entry.actorId === this.userId ||
          (entry.actorId === partnerId && (entry.to === null || entry.to === this.userId)),
      )
      .sort((a, b) => b.at.getTime() - a.at.getTime())
      .slice(0, ACTIVITY_LIMIT)
      .map((entry) => ({
        id: entry.id,
        by: entry.actorId === this.userId ? 'me' : 'partner',
        kind: entry.kind,
        text: entry.text,
        at: new Date(entry.at),
        hearted: entry.heartedBy.size > 0,
      }));
  }

  async setHeart(entryId: string, hearted: boolean): Promise<void> {
    const entry = this.store.entries.find((e) => e.id === entryId);
    const partnerId = this.store.wiring.partnerOf(this.userId);
    if (hearted) {
      if (!entry || entry.actorId !== partnerId) {
        throw new Error('Could not heart it: only the partner’s entries can be hearted');
      }
      entry.heartedBy.add(this.userId);
    } else {
      entry?.heartedBy.delete(this.userId);
    }
  }

  async send(action: PartnerAction): Promise<void> {
    const partnerId = this.store.wiring.partnerOf(this.userId);
    if (!partnerId) throw new TogetherError('not_partnered', 'No partner to send it to');
    const since = this.store.now().getTime() - NUDGE_INTERVAL_MS;
    const nudgedRecently = this.store.entries.some(
      (entry) =>
        entry.actorId === this.userId &&
        entry.kind === 'nudge' &&
        entry.to === partnerId &&
        entry.at.getTime() > since,
    );
    if (action === 'nudge' && nudgedRecently) {
      throw new TogetherError('nudge_too_soon', 'Nudged less than an hour ago');
    }
    this.store.record({ actorId: this.userId, kind: action, to: partnerId });
  }
}
