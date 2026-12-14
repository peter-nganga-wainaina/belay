// Registers Claude with the local sign-in server, once, saves its ID in .env.local for the app's
// Settings, and prints how to connect Claude Code to the local Belay. The hosted project's registration is made by hand (docs/CLAUDE-CONNECTOR.md).
//
//   node scripts/connector/register-local.mjs
import { execSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

import { createClient } from '@supabase/supabase-js';

// Claude Code listens here for the answer. The sign-in server only accepts exact addresses.
const CALLBACK_PORT = 43117;

const status = JSON.parse(
  execSync('npx supabase status -o json', {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  }),
);
const admin = createClient(status.API_URL, status.SECRET_KEY, {
  auth: { persistSession: false },
}).auth.admin.oauth;

const listed = await admin.listClients({ page: 1, perPage: 1000 });
if (listed.error) throw listed.error;
const redirectUri = `http://localhost:${CALLBACK_PORT}/callback`;
let claude = listed.data.clients.find((client) => client.client_name === 'Claude (local)');
if (!claude) {
  const created = await admin.createClient({
    client_name: 'Claude (local)',
    redirect_uris: [redirectUri],
    token_endpoint_auth_method: 'none',
  });
  if (created.error) throw created.error;
  claude = created.data;
}

// The ID is new for each local database, so it stays out of the shared .env.
const ENV_FILE = '.env.local';
const others = (existsSync(ENV_FILE) ? readFileSync(ENV_FILE, 'utf8') : '')
  .split('\n')
  .filter((line) => line && !line.startsWith('EXPO_PUBLIC_CLAUDE_CLIENT_ID='));
writeFileSync(
  ENV_FILE,
  [...others, `EXPO_PUBLIC_CLAUDE_CLIENT_ID=${claude.client_id}`, ''].join('\n'),
);

console.log(`Claude's client ID here: ${claude.client_id}\n`);
console.log('Restart npm run web to see Settings > Claude. Connect Claude Code with:\n');
console.log(
  `claude mcp add --transport http --client-id ${claude.client_id} ` +
    `--callback-port ${CALLBACK_PORT} belay-local ${status.API_URL}/functions/v1/mcp`,
);
