import { createSignedOutFake, TEST_PASSWORD } from '@/auth/testing/signedInFake';

import { FakeClaudeConnection } from '../../FakeClaudeConnection';
import { ApprovalFlow } from '../ApprovalFlow';
import { FakeApprovalRequests } from '../FakeApprovalRequests';

const EMAIL = 'alex@example.com';

async function openPage({ requestId = 'request-1' as string | null } = {}) {
  const auth = await createSignedOutFake(EMAIL);
  const connection = new FakeClaudeConnection();
  const requests = new FakeApprovalRequests(auth, connection);
  return {
    flow: new ApprovalFlow(requestId, { auth, connection, requests }),
    connection,
    requests,
  };
}

describe('approving Claude', () => {
  it('asks the user to sign in first', async () => {
    const { flow } = await openPage();
    expect(flow.screen).toEqual({ kind: 'signIn', error: null });
  });

  it('explains a wrong password and lets them try again', async () => {
    const { flow } = await openPage();
    await flow.signIn(EMAIL, 'not-the-password');
    expect(flow.screen).toEqual({
      kind: 'signIn',
      error: "That email and password don't match. Check them and try again.",
    });
  });

  it('sends someone who has not confirmed their email to the app, where the code is entered', async () => {
    const auth = await createSignedOutFake(EMAIL);
    await auth.signUp({
      email: 'new@example.com',
      password: TEST_PASSWORD,
      name: 'N',
      timeZone: 'UTC',
    });
    const connection = new FakeClaudeConnection();
    const flow = new ApprovalFlow('request-1', {
      auth,
      connection,
      requests: new FakeApprovalRequests(auth, connection),
    });
    await flow.signIn('new@example.com', TEST_PASSWORD);
    expect(flow.screen).toEqual({
      kind: 'signIn',
      error: 'Confirm your email in the Belay app first, then come back here.',
    });
  });

  it('then says who is asking, for which account, and where the user goes next', async () => {
    const { flow } = await openPage();
    await flow.signIn(`  ${EMAIL} `, TEST_PASSWORD);
    expect(flow.screen).toEqual({
      kind: 'choose',
      appName: 'Claude',
      returnsTo: 'claude.ai',
      email: EMAIL,
      error: null,
    });
  });

  it.each(['readOnly', 'full'] as const)('connects Claude with %s access', async (access) => {
    const { flow, connection } = await openPage();
    await flow.signIn(EMAIL, TEST_PASSWORD);
    await flow.allow(access);
    expect(await connection.getMine()).toEqual({ isConnected: true, access });
    expect(flow.screen).toEqual({ kind: 'leaving', url: 'https://claude.ai/callback?code=1' });
  });

  it('leaves Claude out when the user says no', async () => {
    const { flow, connection } = await openPage();
    await flow.signIn(EMAIL, TEST_PASSWORD);
    await flow.deny();
    expect((await connection.getMine()).isConnected).toBe(false);
    expect(flow.screen).toEqual({
      kind: 'leaving',
      url: 'https://claude.ai/callback?error=access_denied',
    });
  });

  it('goes straight back when this connection was approved before', async () => {
    const { flow, requests } = await openPage();
    requests.approvedBefore = true;
    await flow.signIn(EMAIL, TEST_PASSWORD);
    expect(flow.screen).toEqual({ kind: 'leaving', url: 'https://claude.ai/callback?code=1' });
  });

  it('says to start from Claude when opened without a request', async () => {
    expect((await openPage({ requestId: null })).flow.screen).toEqual({
      kind: 'problem',
      message: 'Start from Claude instead: connect Belay there, and it opens this page for you.',
    });
  });

  it('says to start again from Claude when the request is too old', async () => {
    const message = 'This link has expired. Go back to Claude and connect Belay again.';
    const { flow } = await openPage({ requestId: 'an-old-request' });
    await flow.signIn(EMAIL, TEST_PASSWORD);
    expect(flow.screen).toEqual({ kind: 'problem', message });
  });

  it('stays on the choice, not connected, if the access choice cannot be saved', async () => {
    const { flow, connection } = await openPage();
    await flow.signIn(EMAIL, TEST_PASSWORD);
    connection.setAccess = async () => {
      throw new Error('offline');
    };
    await flow.allow('readOnly');
    expect((await connection.getMine()).isConnected).toBe(false);
    expect(flow.screen).toMatchObject({
      kind: 'choose',
      error: 'Something went wrong on our side. Please try again.',
    });
  });
});
