import { SupabaseApprovalRequests } from '@/claude/approval/SupabaseApprovalRequests';
import { SupabaseClaudeConnection } from '@/claude/SupabaseClaudeConnection';

import { askToConnect, registerApp } from './claude';
import { newSignedInClient } from './localSupabase';

describe('SupabaseApprovalRequests', () => {
  it('loads who is asking and where the user goes back to', async () => {
    const { requestId } = await askToConnect(await registerApp('Claude'));
    const requests = new SupabaseApprovalRequests(await newSignedInClient());
    expect(await requests.load(requestId)).toEqual({
      status: 'waiting',
      appName: 'Claude',
      returnsTo: 'localhost:43117',
    });
  });

  it('denying connects nothing and tells Claude so', async () => {
    const { requestId } = await askToConnect(await registerApp());
    const user = await newSignedInClient();
    const requests = new SupabaseApprovalRequests(user);
    await requests.load(requestId);

    const next = new URL(await requests.deny(requestId));

    expect(next.searchParams.get('error')).toBe('access_denied');
    expect(next.searchParams.get('code')).toBeNull();
    expect((await new SupabaseClaudeConnection(user).getMine()).isConnected).toBe(false);
  });

  it('asks nothing when the same app was approved before', async () => {
    const clientId = await registerApp();
    const requests = new SupabaseApprovalRequests(await newSignedInClient());
    const first = await askToConnect(clientId);
    await requests.load(first.requestId);
    await requests.approve(first.requestId);

    const again = await askToConnect(clientId);

    const loaded = await requests.load(again.requestId);
    expect(loaded).toEqual({ status: 'approved', url: expect.stringContaining('code=') });
  });

  it('finds no request for a made-up or already used id', async () => {
    const requests = new SupabaseApprovalRequests(await newSignedInClient());
    expect(await requests.load('not-a-request')).toBeNull();

    const { requestId } = await askToConnect(await registerApp());
    await requests.load(requestId);
    await requests.deny(requestId);
    expect(await requests.load(requestId)).toBeNull();
  });
});
