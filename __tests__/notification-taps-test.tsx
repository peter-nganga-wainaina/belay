// Integration test: tapping a notification opens its screen, through the real route tree, with
// fakes for Auth, storage and the phone.
import { renderRouter, screen, waitFor } from 'expo-router/testing-library';

import { createSignedInFake } from '@/auth/testing/signedInFake';
import { fakeServices } from '@/services/testing/fakeServices';

const APP_DIR = './src/app';

let mockFake: ReturnType<typeof fakeServices>;
jest.mock('@/services/realServices', () => ({ realServices: () => mockFake.services }));

beforeEach(async () => {
  mockFake = fakeServices(await createSignedInFake());
});

test("tapping a partner's push opens Together", async () => {
  await renderRouter(APP_DIR, { initialUrl: '/settings/notifications' });
  await screen.findByLabelText('Habit reminders');

  mockFake.notificationTaps.tap({ url: '/together' });

  await waitFor(() => expect(screen).toHavePathname('/together'));
});

test('tapping a reminder opens Today', async () => {
  await renderRouter(APP_DIR, { initialUrl: '/together' });
  await screen.findByText(/Pair with your partner in Settings/);

  mockFake.notificationTaps.tap({ url: '/' });

  await waitFor(() => expect(screen).toHavePathname('/'));
});

test('a notification Belay did not send opens nothing', async () => {
  await renderRouter(APP_DIR, { initialUrl: '/settings/notifications' });
  await screen.findByLabelText('Habit reminders');

  mockFake.notificationTaps.tap({ url: 'https://example.com' });
  // The screen never changes, given time for a navigation to land.
  await expect(
    waitFor(() => expect(screen).not.toHavePathname('/settings/notifications'), { timeout: 300 }),
  ).rejects.toThrow();
});
