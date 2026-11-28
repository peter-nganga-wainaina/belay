// In-memory partnerships for tests. FakePartnershipStore plays the database (shared by every
// user); each repository acts as one signed-in user, with the rules the database functions
// keep: one partnership per user, codes that work once and expire, a new code replacing the old.

import { INVITE_CODE_ALPHABET, normaliseInviteCode } from './inviteCode';
import {
  INVITE_DAYS,
  type Partner,
  type Partnership,
  PartnershipError,
  type PartnershipRepository,
} from './Partnership';

type StoredPartnership = {
  userA: string;
  userB: string | null;
  code: string | null;
  expiresAt: Date | null;
  joinedAt: Date | null;
};

const DAY = 24 * 60 * 60 * 1000;

export class FakePartnershipStore {
  readonly partnerships: StoredPartnership[] = [];
  private readonly names = new Map<string, string>();
  private codesMade = 0;

  constructor(readonly now: () => Date = () => new Date()) {}

  repositoryFor(user: Partner): PartnershipRepository {
    this.names.set(user.id, user.name);
    return new FakePartnershipRepository(this, user.id);
  }

  /** The user's partner once joined, or null; other fake stores use it as their partnerships table. */
  partnerOf(userId: string): string | null {
    const joined = this.partnerships.find(
      (p) => p.userB !== null && (p.userA === userId || p.userB === userId),
    );
    if (!joined) return null;
    return joined.userA === userId ? joined.userB : joined.userA;
  }

  nameOf(userId: string): string {
    return this.names.get(userId) ?? '';
  }

  /** A fresh code in the database's format: a counter written in the code alphabet, so unique. */
  newCode(): string {
    let n = ++this.codesMade;
    let code = '';
    for (let i = 0; i < 8; i++) {
      code = INVITE_CODE_ALPHABET[n % INVITE_CODE_ALPHABET.length] + code;
      n = Math.floor(n / INVITE_CODE_ALPHABET.length);
    }
    return normaliseInviteCode(code);
  }
}

class FakePartnershipRepository implements PartnershipRepository {
  constructor(
    private readonly store: FakePartnershipStore,
    private readonly userId: string,
  ) {}

  async getMine(): Promise<Partnership> {
    const mine = this.mine();
    if (!mine) return { status: 'none' };
    if (mine.userB === null) {
      return { status: 'inviting', code: mine.code!, expiresAt: new Date(mine.expiresAt!) };
    }
    const partnerId = mine.userA === this.userId ? mine.userB : mine.userA;
    return {
      status: 'partnered',
      partner: { id: partnerId, name: this.store.nameOf(partnerId) },
      since: new Date(mine.joinedAt!),
    };
  }

  async createInvite(): Promise<Partnership> {
    this.ensureNoPartner();
    this.removeOwnInvite();
    this.store.partnerships.push({
      userA: this.userId,
      userB: null,
      code: this.store.newCode(),
      expiresAt: new Date(this.store.now().getTime() + INVITE_DAYS * DAY),
      joinedAt: null,
    });
    return this.getMine();
  }

  async join(code: string): Promise<Partnership> {
    this.ensureNoPartner();
    const invite = this.store.partnerships.find(
      (p) => p.code === normaliseInviteCode(code) && p.expiresAt! > this.store.now(),
    );
    if (!invite) throw new PartnershipError('code_not_found', 'Invite code not found');
    if (invite.userA === this.userId) {
      throw new PartnershipError('own_code', 'That is your own invite code');
    }
    this.removeOwnInvite();
    Object.assign(invite, {
      userB: this.userId,
      code: null,
      expiresAt: null,
      joinedAt: this.store.now(),
    });
    return this.getMine();
  }

  async leave(): Promise<void> {
    const mine = this.mine();
    if (mine) this.store.partnerships.splice(this.store.partnerships.indexOf(mine), 1);
  }

  private mine(): StoredPartnership | undefined {
    return this.store.partnerships.find((p) => p.userA === this.userId || p.userB === this.userId);
  }

  private ensureNoPartner() {
    if (this.mine()?.userB) {
      throw new PartnershipError('already_partnered', 'You already have a partner');
    }
  }

  private removeOwnInvite() {
    const own = this.store.partnerships.findIndex((p) => p.userA === this.userId);
    if (own >= 0) this.store.partnerships.splice(own, 1);
  }
}
