// In-memory AuthService for tests. It follows the same contract as Supabase Auth
// (src/auth/testing/authContract.ts), so screens tested against it behave the same for real.

import {
  AuthError,
  type AuthService,
  type Session,
  type SessionListener,
  type SignUpDetails,
} from './AuthService';

const MINIMUM_PASSWORD_LENGTH = 10;

type Account = {
  id: string;
  email: string;
  password: string;
  isConfirmed: boolean;
  latestCode: string;
  lastEmailSentAt: number;
};

export type FakeAuthOptions = {
  /** Time between emails to the same address, like Supabase's max_frequency. */
  emailCooldownMs?: number;
  /** Clock in milliseconds; tests can pass their own to skip the cooldown without waiting. */
  now?: () => number;
};

export class FakeAuthService implements AuthService {
  private readonly accounts = new Map<string, Account>();
  private readonly listeners = new Set<SessionListener>();
  private session: Session | null = null;
  private nextUserNumber = 1;
  private readonly emailCooldownMs: number;
  private readonly now: () => number;

  constructor({ emailCooldownMs = 60_000, now = Date.now }: FakeAuthOptions = {}) {
    this.emailCooldownMs = emailCooldownMs;
    this.now = now;
  }

  /** Test helper: the code in the most recent email to this address. */
  latestCodeSentTo(email: string): string {
    const account = this.accounts.get(email);
    if (!account) throw new Error(`No email was sent to ${email}`);
    return account.latestCode;
  }

  async signUp({ email, password }: SignUpDetails): Promise<void> {
    if (password.length < MINIMUM_PASSWORD_LENGTH) {
      throw new AuthError(
        'weak_password',
        `Password must be at least ${MINIMUM_PASSWORD_LENGTH} characters`,
      );
    }
    const existing = this.accounts.get(email);
    if (existing?.isConfirmed) {
      throw new AuthError('email_taken', 'User already registered');
    }
    if (existing) {
      this.emailNewCode(existing);
      return;
    }
    const account: Account = {
      id: `user-${this.nextUserNumber++}`,
      email,
      password,
      isConfirmed: false,
      latestCode: '',
      lastEmailSentAt: 0,
    };
    this.accounts.set(email, account);
    this.emailNewCode(account);
  }

  async confirmSignUp(email: string, code: string): Promise<Session> {
    const account = this.accounts.get(email);
    if (!account || account.latestCode !== code) {
      throw new AuthError('invalid_code', 'Token has expired or is invalid');
    }
    account.isConfirmed = true;
    return this.startSession(account);
  }

  async resendConfirmation(email: string): Promise<void> {
    const account = this.accounts.get(email);
    if (!account || account.isConfirmed) return;
    if (this.now() - account.lastEmailSentAt < this.emailCooldownMs) {
      throw new AuthError('rate_limited', 'Email rate limit exceeded');
    }
    this.emailNewCode(account);
  }

  async signIn(email: string, password: string): Promise<Session> {
    const account = this.accounts.get(email);
    if (!account || account.password !== password) {
      throw new AuthError('invalid_credentials', 'Invalid login credentials');
    }
    if (!account.isConfirmed) {
      throw new AuthError('email_not_confirmed', 'Email not confirmed');
    }
    return this.startSession(account);
  }

  async signOut(): Promise<void> {
    this.session = null;
    this.notify();
  }

  async getSession(): Promise<Session | null> {
    return this.session;
  }

  onSessionChange(listener: SessionListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private emailNewCode(account: Account) {
    account.latestCode = String(Math.floor(Math.random() * 1_000_000)).padStart(6, '0');
    account.lastEmailSentAt = this.now();
  }

  private startSession(account: Account): Session {
    this.session = { user: { id: account.id, email: account.email } };
    this.notify();
    return this.session;
  }

  private notify() {
    for (const listener of this.listeners) listener(this.session);
  }
}
