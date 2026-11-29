import { execSync } from 'node:child_process';

import { createClient, type SupabaseClient } from '@supabase/supabase-js';

type LocalStack = { apiUrl: string; publishableKey: string; secretKey: string; mailpitUrl: string };

let stack: LocalStack | undefined;

/** Connection details of the running local stack, read from the Supabase CLI. */
export function localStack(): LocalStack {
  if (!stack) {
    const status = JSON.parse(execSync('npx supabase status -o json', { encoding: 'utf8' }));
    stack = {
      apiUrl: status.API_URL,
      publishableKey: status.PUBLISHABLE_KEY,
      secretKey: status.SECRET_KEY,
      mailpitUrl: status.MAILPIT_URL,
    };
  }
  return stack;
}

/** A client with its own in-memory session, like one phone running the app. */
export function newClient(): SupabaseClient {
  const { apiUrl, publishableKey } = localStack();
  return createClient(apiUrl, publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

/**
 * A client with the local stack's secret key, which bypasses Row Level Security, for checking
 * what the server side (the push sender) sees. Only ever the local CLI's demo key.
 */
export function newAdminClient(): SupabaseClient {
  const { apiUrl, secretKey } = localStack();
  return createClient(apiUrl, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function newestEmailText(email: string): Promise<string | undefined> {
  const { mailpitUrl } = localStack();
  const query = encodeURIComponent(`to:"${email}"`);
  const search = await fetch(`${mailpitUrl}/api/v1/search?limit=1&query=${query}`).then((r) =>
    r.json(),
  );
  const newest = search.messages?.[0];
  if (!newest) return undefined;
  const message = await fetch(`${mailpitUrl}/api/v1/message/${newest.ID}`).then((r) => r.json());
  return message.Text;
}

const findCode = (text: string | undefined) => (text && /\b(\d{6})\b/.exec(text)?.[1]) || undefined;

/** A client signed in as a brand-new, confirmed user, like one person's phone. */
export async function newSignedInClient(
  profile: { name?: string; timeZone?: string } = {},
): Promise<SupabaseClient> {
  const client = newClient();
  const email = `user-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@test.belay`;
  const signUp = await client.auth.signUp({
    email,
    password: 'correct-horse-battery',
    // Read by the profiles trigger, the same way SupabaseAuthService sends them.
    options: { data: { name: profile.name, time_zone: profile.timeZone } },
  });
  if (signUp.error) throw signUp.error;
  const verify = await client.auth.verifyOtp({
    email,
    token: await readLatestCode(email),
    type: 'email',
  });
  if (verify.error) throw verify.error;
  return client;
}

/** Two brand-new signed-in users who are partners, paired with an invite code. */
export async function newPartnerClients(): Promise<[SupabaseClient, SupabaseClient]> {
  const [a, b] = await Promise.all([newSignedInClient(), newSignedInClient()]);
  const invite = await a.rpc('create_invite');
  if (invite.error) throw invite.error;
  const joined = await b.rpc('join_partnership', { code: invite.data });
  if (joined.error) throw joined.error;
  return [a, b];
}

/** Waits for the newest email to this address in Mailpit and returns its 6-digit code. */
export async function readLatestCode(email: string): Promise<string> {
  let text: string | undefined;
  for (let attempt = 0; attempt < 25; attempt++) {
    text = await newestEmailText(email);
    const code = findCode(text);
    if (code) return code;
    await sleep(200);
  }
  throw new Error(
    text
      ? `The newest email to ${email} has no code. Is it Supabase's default template?\n${text}`
      : `No email arrived for ${email}`,
  );
}

/**
 * Waits until Auth sends emails with our code template. Just after the stack starts, Auth
 * can't fetch the template yet and falls back to Supabase's default (a link, no code), so
 * tests run straight after a start would fail. Probes with throwaway sign-ups until a code
 * arrives.
 */
export async function waitForCodeEmails(timeoutMs = 60_000): Promise<void> {
  const { apiUrl, publishableKey } = localStack();
  const deadline = Date.now() + timeoutMs;
  for (let probe = 1; Date.now() < deadline; probe++) {
    const email = `template-probe-${Date.now()}-${probe}@test.belay`;
    const response = await fetch(`${apiUrl}/auth/v1/signup`, {
      method: 'POST',
      headers: { apikey: publishableKey, 'content-type': 'application/json' },
      body: JSON.stringify({ email, password: 'correct-horse-battery' }),
    });
    if (!response.ok) throw new Error(`Probe sign-up failed: ${response.status}`);
    for (let attempt = 0; attempt < 10; attempt++) {
      const text = await newestEmailText(email);
      if (findCode(text)) return;
      if (text) break;
      await sleep(200);
    }
    await sleep(1000);
  }
  throw new Error(`Auth still sends emails without a code after ${timeoutMs / 1000}s`);
}
