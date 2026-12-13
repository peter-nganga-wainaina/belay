// Plays Claude: signs in to Belay through Supabase's sign-in server as Claude does (a code
// exchanged with PKCE), then calls the connector over HTTP.

import { createHash, randomBytes } from 'node:crypto';

import { type SupabaseClient } from '@supabase/supabase-js';

import { SupabaseApprovalRequests } from '@/claude/approval/SupabaseApprovalRequests';

import { localStack, newAdminClient } from './localSupabase';

const REDIRECT_URI = 'http://localhost:43117/callback';

export type Claude = {
  accessToken: string;
  refreshToken: string;
  clientId: string;
  /** Calls a tool; fails with the tool's own message if it reports an error. */
  call<Result = any>(tool: string, input?: object): Promise<Result>;
  listTools(): Promise<{ name: string; annotations: { readOnlyHint: boolean } }[]>;
};

/** Registers a new app, as the owner does once by hand for Claude. */
export async function registerApp(name = 'Claude'): Promise<string> {
  const { data, error } = await newAdminClient().auth.admin.oauth.createClient({
    client_name: name,
    redirect_uris: [REDIRECT_URI],
    token_endpoint_auth_method: 'none',
  });
  if (error) throw error;
  return data.client_id;
}

/** Claude asking to connect: the request the approval page opens with. */
export async function askToConnect(
  clientId: string,
): Promise<{ requestId: string; verifier: string }> {
  const verifier = randomBytes(32).toString('base64url');
  const authorize = new URL(`${localStack().apiUrl}/auth/v1/oauth/authorize`);
  authorize.search = new URLSearchParams({
    response_type: 'code',
    client_id: clientId,
    redirect_uri: REDIRECT_URI,
    code_challenge: createHash('sha256').update(verifier).digest('base64url'),
    code_challenge_method: 'S256',
    state: 'test-state',
  }).toString();
  const asked = await fetch(authorize, { redirect: 'manual' });
  const approvalPage = new URL(asked.headers.get('location') ?? 'missing:');
  const requestId = approvalPage.searchParams.get('authorization_id');
  if (!requestId) throw new Error(`No approval was asked for: ${approvalPage}`);
  return { requestId, verifier };
}

/** Connects Claude to the signed-in user's Belay, approving it as the approval page does. */
export async function connectClaude(user: SupabaseClient): Promise<Claude> {
  const { apiUrl } = localStack();
  const clientId = await registerApp();
  const { requestId, verifier } = await askToConnect(clientId);
  const requests = new SupabaseApprovalRequests(user);
  await requests.load(requestId);
  const code = new URL(await requests.approve(requestId)).searchParams.get('code');
  const response = await fetch(`${apiUrl}/auth/v1/oauth/token`, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      client_id: clientId,
      redirect_uri: REDIRECT_URI,
      code: code ?? '',
      code_verifier: verifier,
    }),
  });
  const tokens = await response.json();
  if (!response.ok) throw new Error(`No token: ${JSON.stringify(tokens)}`);
  return {
    accessToken: tokens.access_token,
    refreshToken: tokens.refresh_token,
    clientId,
    call: async (name, input = {}) => {
      const result = await rpc(tokens.access_token, 'tools/call', { name, arguments: input });
      const text = result.content[0].text;
      if (result.isError) throw new Error(text);
      return JSON.parse(text);
    },
    listTools: async () => (await rpc(tokens.access_token, 'tools/list', {})).tools,
  };
}

async function rpc(token: string, method: string, params: object): Promise<any> {
  const response = await callConnector({ jsonrpc: '2.0', id: 1, method, params }, token);
  const body = await response.text();
  if (!response.ok) throw new Error(`${response.status}: ${body}`);
  // The server may answer as JSON or as a one-message event stream.
  const json = /^data: (.*)$/m.exec(body)?.[1] ?? body;
  const { result, error } = JSON.parse(json);
  if (error) throw new Error(error.message);
  return result;
}

export function callConnector(body: object, token?: string): Promise<Response> {
  return fetch(`${localStack().apiUrl}/functions/v1/mcp`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      accept: 'application/json, text/event-stream',
      'mcp-protocol-version': '2025-06-18',
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  });
}
