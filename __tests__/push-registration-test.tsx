// Integration test: the phone registers for pushes once paired, and is forgotten on sign-out,
// through the real route tree, with fakes for Auth, storage and the phone.
import { fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';

import { createSignedInFake } from '@/auth/testing/signedInFake';
import { FAKE_PHONE, fakeServices } from '@/services/testing/fakeServices';

const APP_DIR = './src/app';

let mockFake: ReturnType<typeof fakeServices>;
let myId: string;
jest.mock('@/services/realServices', () => ({ realServices: () => mockFake.services }));

beforeEach(async () => {
  mockFake = fakeServices(await createSignedInFake());
  myId = (await mockFake.services.auth.getSession())!.user.id;
});

async function pairWithSam() {
  const invite = await mockFake.partnershipStore
    .repositoryFor({ id: 'sam', name: 'Sam' })
    .createInvite();
  if (invite.status !== 'inviting') throw new Error('Expected an invite');
  await mockFake.services.partnership.join(invite.code);
}

test('once paired, the phone is registered for pushes', async () => {
  await pairWithSam();

  await renderRouter(APP_DIR);

  await waitFor(() => expect(mockFake.pushTokenStore.ownersOf(FAKE_PHONE.token)).toEqual([myId]));
});

test('without a partner, the phone is not registered', async () => {
  await renderRouter(APP_DIR);
  await screen.findByRole('header', { name: 'Today' });

  expect(mockFake.pushTokenStore.ownersOf(FAKE_PHONE.token)).toEqual([]);
});

test('signing out stops pushes and cancels waiting reminders on this phone', async () => {
  await pairWithSam();
  await mockFake.services.habits.add({
    title: 'Read',
    minutes: null,
    remindAt: '23:55',
    shared: false,
    timesPerWeek: null,
  });
  await renderRouter(APP_DIR, { initialUrl: '/settings' });
  await waitFor(() => expect(mockFake.pushTokenStore.ownersOf(FAKE_PHONE.token)).toEqual([myId]));
  await waitFor(() => expect(mockFake.reminders.waiting.length).toBeGreaterThan(0));

  await fireEvent.press(await screen.findByRole('button', { name: 'Sign out' }));

  await waitFor(() => expect(screen).toHavePathname('/sign-in'));
  expect(mockFake.pushTokenStore.ownersOf(FAKE_PHONE.token)).toEqual([]);
  expect(mockFake.reminders.waiting).toEqual([]);
});
