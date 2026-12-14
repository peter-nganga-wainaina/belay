import { type ClaudeSetup } from './ClaudeConnection';

/**
 * Where Claude connects and the ID it is registered under (node scripts/connector/register-local.mjs here; see
 * docs/CLAUDE-CONNECTOR.md for the hosted project). Null until that ID is set.
 */
export function claudeSetup(): ClaudeSetup | null {
  // Expo inlines EXPO_PUBLIC_ variables at build time, so they must be read by their full name.
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const clientId = process.env.EXPO_PUBLIC_CLAUDE_CLIENT_ID;
  return url && clientId ? { address: `${url}/functions/v1/mcp`, clientId } : null;
}
