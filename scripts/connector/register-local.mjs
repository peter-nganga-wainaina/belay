// Registers Claude with the local sign-in server, once, and prints how to connect Claude Code to
// the local Belay. The hosted project's registration is made by hand (docs/CLAUDE-CONNECTOR.md).
//
//   npm run connector:register
import { execSync } from 'node:child_process';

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

console.log(`Claude's client ID here: ${claude.client_id}\n`);
console.log('Connect Claude Code with:\n');
console.log(
  `claude mcp add --transport http --client-id ${claude.client_id} ` +
    `--callback-port ${CALLBACK_PORT} belay-local ${status.API_URL}/functions/v1/mcp`,
);
