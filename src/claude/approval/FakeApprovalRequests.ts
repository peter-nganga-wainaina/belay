import { type AuthService } from '@/auth/AuthService';

import { type FakeClaudeConnection } from '../FakeClaudeConnection';
import { type ApprovalRequest, type ApprovalRequests } from './ApprovalFlow';

/** The sign-in server with one request waiting, 'request-1', from Claude. */
export class FakeApprovalRequests implements ApprovalRequests {
  approvedBefore = false;

  constructor(
    private readonly auth: AuthService,
    private readonly connection: FakeClaudeConnection,
  ) {}

  async load(requestId: string): Promise<ApprovalRequest | null> {
    await this.requireSignedIn();
    if (requestId !== 'request-1') return null;
    return this.approvedBefore
      ? { status: 'approved', url: 'https://claude.ai/callback?code=1' }
      : { status: 'waiting', appName: 'Claude', returnsTo: 'claude.ai' };
  }

  async approve(): Promise<string> {
    await this.requireSignedIn();
    this.connection.connect();
    return 'https://claude.ai/callback?code=1';
  }

  async deny(): Promise<string> {
    await this.requireSignedIn();
    return 'https://claude.ai/callback?error=access_denied';
  }

  private async requireSignedIn() {
    if (!(await this.auth.getSession())) throw new Error('Not signed in');
  }
}
