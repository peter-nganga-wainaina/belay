// The approval page Claude sends the user to when they connect Belay: sign in, choose what
// Claude may do, allow or deny. Kept apart from the page's HTML so it can be tested.

import { AuthError, type AuthService } from '@/auth/AuthService';
import { authErrorMessage } from '@/auth/authErrorMessage';

import { type ClaudeAccess, type ClaudeConnectionRepository } from '../ClaudeConnection';

/** What the page shows. */
export type ApprovalScreen =
  | { kind: 'signIn'; error: string | null }
  | {
      kind: 'choose';
      appName: string;
      /** The site the user goes back to, so a stranger's app can't pass as Claude. */
      returnsTo: string;
      email: string;
      error: string | null;
    }
  | { kind: 'leaving'; url: string }
  | { kind: 'problem'; message: string };

export type ApprovalRequest =
  | { status: 'waiting'; appName: string; returnsTo: string }
  /** Approved on an earlier visit, so the sign-in server asks nothing. */
  | { status: 'approved'; url: string };

/** The sign-in server's side: what an app asked for, and the user's answer. */
export interface ApprovalRequests {
  /** Null when there is no such request, or it has expired. Needs a signed-in user. */
  load(requestId: string): Promise<ApprovalRequest | null>;
  /** Both return where to send the user next. */
  approve(requestId: string): Promise<string>;
  deny(requestId: string): Promise<string>;
}

type Services = {
  auth: AuthService;
  connection: ClaudeConnectionRepository;
  requests: ApprovalRequests;
};

const NO_REQUEST =
  'Start from Claude instead: connect Belay there, and it opens this page for you.';
const EXPIRED = 'This link has expired. Go back to Claude and connect Belay again.';

export class ApprovalFlow {
  screen: ApprovalScreen;
  private readonly requestId: string;

  constructor(
    requestId: string | null,
    private readonly services: Services,
  ) {
    this.requestId = requestId ?? '';
    this.screen = requestId
      ? { kind: 'signIn', error: null }
      : { kind: 'problem', message: NO_REQUEST };
  }

  async signIn(email: string, password: string): Promise<void> {
    try {
      const { user } = await this.services.auth.signIn(email.trim(), password);
      const request = await this.services.requests.load(this.requestId);
      if (!request) {
        this.screen = { kind: 'problem', message: EXPIRED };
      } else if (request.status === 'approved') {
        this.screen = { kind: 'leaving', url: request.url };
      } else {
        const { appName, returnsTo } = request;
        this.screen = { kind: 'choose', appName, returnsTo, email: user.email, error: null };
      }
    } catch (error) {
      this.screen = { kind: 'signIn', error: signInErrorMessage(error) };
    }
  }

  async allow(access: ClaudeAccess): Promise<void> {
    await this.answer(async () => {
      // Before approving, so Claude never starts with more than was chosen.
      await this.services.connection.setAccess(access);
      return this.services.requests.approve(this.requestId);
    });
  }

  async deny(): Promise<void> {
    await this.answer(() => this.services.requests.deny(this.requestId));
  }

  private async answer(send: () => Promise<string>): Promise<void> {
    const { screen } = this;
    if (screen.kind !== 'choose') throw new Error('There is nothing to answer yet');
    try {
      this.screen = { kind: 'leaving', url: await send() };
    } catch (error) {
      this.screen = { ...screen, error: authErrorMessage(error) };
    }
  }
}

function signInErrorMessage(error: unknown): string {
  // The app's own message says a code was sent, but this page has nowhere to enter one.
  if (error instanceof AuthError && error.kind === 'email_not_confirmed') {
    return 'Confirm your email in the Belay app first, then come back here.';
  }
  return authErrorMessage(error);
}
