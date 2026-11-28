// Live updates through Supabase Realtime: a change the user may see reaches their app within
// seconds, and the partner's private changes never do.

import { type SupabaseClient } from '@supabase/supabase-js';

import { SupabaseLiveUpdates } from '@/live/SupabaseLiveUpdates';
import { SupabaseTasksRepository } from '@/tasks/SupabaseTasksRepository';

import { newPartnerClients } from './localSupabase';

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Listens as one user; `changes` counts the signals after it connected. Changes from just before
 * (signing up, pairing) can still arrive after connecting, so it waits for them to stop first.
 */
async function listen(client: SupabaseClient) {
  const listening = { changes: 0, stop: () => {} };
  let connected!: () => void;
  const ready = new Promise<void>((resolve) => (connected = resolve));
  let calls = 0;
  listening.stop = new SupabaseLiveUpdates(client).subscribe(() => {
    calls += 1;
    if (calls === 1) connected();
    else listening.changes += 1;
  });
  await ready;
  await settle(listening);
  listening.changes = 0;
  return listening;
}

/** Waits until no signal has arrived for a second and a half. */
async function settle(listening: { changes: number }) {
  let seen = -1;
  while (seen !== listening.changes) {
    seen = listening.changes;
    await sleep(1_500);
  }
}

async function waitUntil(condition: () => boolean, timeoutMs: number) {
  const deadline = Date.now() + timeoutMs;
  while (!condition() && Date.now() < deadline) await sleep(100);
}

let stops: (() => void)[] = [];
afterEach(() => {
  stops.forEach((stop) => stop());
  stops = [];
});

test('the partner finishing a shared to-do reaches the user within seconds', async () => {
  const [alex, sam] = await newPartnerClients();
  const alexListening = await listen(alex);
  stops.push(alexListening.stop);

  const samsTasks = new SupabaseTasksRepository(sam);
  const task = await samsTasks.add({ title: 'Buy paint', dueDate: null, shared: true });
  await samsTasks.setDone(task.id, true);

  await waitUntil(() => alexListening.changes > 0, 10_000);
  expect(alexListening.changes).toBeGreaterThan(0);
}, 30_000);

test('the partner’s private changes never reach the user', async () => {
  const [alex, sam] = await newPartnerClients();
  const alexListening = await listen(alex);
  stops.push(alexListening.stop);

  const samsTasks = new SupabaseTasksRepository(sam);
  const task = await samsTasks.add({ title: 'Call bank', dueDate: null, shared: false });
  await samsTasks.setDone(task.id, true);

  // Long enough for a shared change to arrive (the test above sees one well within this).
  await sleep(3_000);
  expect(alexListening.changes).toBe(0);
}, 30_000);
