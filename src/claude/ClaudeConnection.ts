// The app's view of the user's Claude connection. Screens depend on this, never on Supabase.

/** readOnly: Claude sees what the user sees. full: it can also tick, add and edit for them. */
export type ClaudeAccess = 'readOnly' | 'full';

export type ClaudeConnection = {
  isConnected: boolean;
  /** What Claude may do; readOnly until the user chooses otherwise. */
  access: ClaudeAccess;
};

/** What someone types into Claude to connect it to Belay. */
export type ClaudeSetup = { address: string; clientId: string };

export interface ClaudeConnectionRepository {
  getMine(): Promise<ClaudeConnection>;
  /** Takes effect from Claude's next request. Kept for next time if Claude isn't connected. */
  setAccess(access: ClaudeAccess): Promise<void>;
  /** Signs Claude out at once and returns the choice to read-only. */
  disconnect(): Promise<void>;
}
