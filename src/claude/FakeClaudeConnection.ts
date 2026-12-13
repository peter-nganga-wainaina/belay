import {
  type ClaudeAccess,
  type ClaudeConnection,
  type ClaudeConnectionRepository,
} from './ClaudeConnection';

/** One user's Claude connection in memory. */
export class FakeClaudeConnection implements ClaudeConnectionRepository {
  private connection: ClaudeConnection = { isConnected: false, access: 'readOnly' };

  /** Test helper: what approving Claude on the approval page does. */
  connect(): void {
    this.connection = { ...this.connection, isConnected: true };
  }

  async getMine(): Promise<ClaudeConnection> {
    return { ...this.connection };
  }

  async setAccess(access: ClaudeAccess): Promise<void> {
    this.connection = { ...this.connection, access };
  }

  async disconnect(): Promise<void> {
    this.connection = { isConnected: false, access: 'readOnly' };
  }
}
