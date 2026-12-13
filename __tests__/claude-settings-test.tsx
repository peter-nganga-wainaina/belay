// Integration test: Settings › Claude and the note to partners, through the real route tree with
// fakes.
import { fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { Share } from 'react-native';

import { createSignedInFake } from '@/auth/testing/signedInFake';
import { fakeServices } from '@/services/testing/fakeServices';

const APP_DIR = './src/app';

let mockFake: ReturnType<typeof fakeServices>;
jest.mock('@/services/realServices', () => ({ realServices: () => mockFake.services }));

beforeEach(async () => {
  mockFake = fakeServices(await createSignedInFake());
});
afterEach(() => jest.restoreAllMocks());

const open = (initialUrl: string) => renderRouter(APP_DIR, { initialUrl });
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
const connection = () => mockFake.claudeConnection.getMine();

test('the Settings list says whether Claude is connected and what it may do', async () => {
  await open('/settings');
  expect(await screen.findByText('Not connected')).toBeOnTheScreen();

  mockFake.claudeConnection.connect();
  await press('Claude');
  await screen.findByRole('button', { name: 'Disconnect Claude' });
  await press('Back to Settings');

  expect(await screen.findByText('Connected · read-only')).toBeOnTheScreen();
});

test('there is no Claude row where Claude is not set up', async () => {
  mockFake.services.claudeSetup = null;
  await open('/settings');
  await screen.findByText('Not paired yet');

  expect(screen.queryByRole('button', { name: 'Claude' })).not.toBeOnTheScreen();
});

test('before connecting, the page gives the address and ID, and can send them on', async () => {
  const share = jest.spyOn(Share, 'share').mockResolvedValue({
    action: Share.sharedAction,
    activityType: undefined,
  });
  await open('/settings/claude');

  expect(await screen.findByText('https://belay.test/functions/v1/mcp')).toBeOnTheScreen();
  expect(screen.getByText('claude-client-id')).toBeOnTheScreen();
  await press('Send these to my computer');

  const { message } = share.mock.calls[0]![0] as { message: string };
  expect(message).toContain('https://belay.test/functions/v1/mcp');
  expect(message).toContain('claude-client-id');
});

test('switching to full access and back is saved', async () => {
  mockFake.claudeConnection.connect();
  await open('/settings/claude');

  await fireEvent.press(await screen.findByRole('radio', { name: 'Full access' }));
  await waitFor(() => expect(screen.getByRole('radio', { name: 'Full access' })).toBeChecked());
  expect((await connection()).access).toBe('full');

  await fireEvent.press(screen.getByRole('radio', { name: 'Read-only' }));
  await waitFor(() => expect(screen.getByRole('radio', { name: 'Read-only' })).toBeChecked());
  expect((await connection()).access).toBe('readOnly');
});

test('a change that fails says so and shows what is still set', async () => {
  mockFake.claudeConnection.connect();
  mockFake.claudeConnection.setAccess = async () => {
    throw new Error('offline');
  };
  await open('/settings/claude');

  await fireEvent.press(await screen.findByRole('radio', { name: 'Full access' }));

  expect(await screen.findByText("That didn't save. Try again.")).toBeOnTheScreen();
  expect(screen.getByRole('radio', { name: 'Read-only' })).toBeChecked();
});

test('disconnecting asks first, then shows how to connect again', async () => {
  mockFake.claudeConnection.connect();
  await open('/settings/claude');
  await screen.findByRole('button', { name: 'Disconnect Claude' });

  await press('Disconnect Claude');
  expect((await connection()).isConnected).toBe(true);
  await press('Yes, disconnect');

  expect(await screen.findByText('claude-client-id')).toBeOnTheScreen();
  expect((await connection()).isConnected).toBe(false);
});

test('Settings › Partner says a partner can use what is shared with Claude', async () => {
  const invite = await mockFake.partnershipStore
    .repositoryFor({ id: 'sam', name: 'Sam' })
    .createInvite();
  if (invite.status !== 'inviting') throw new Error('Expected an invite');
  await mockFake.services.partnership.join(invite.code);
  await open('/settings/partner');

  expect(
    await screen.findByText(/If Sam connects Claude to Belay, it can read what you share/),
  ).toBeOnTheScreen();
});
