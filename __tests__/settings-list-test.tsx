// Integration test: the Settings list and each page it opens, through the real route tree with fakes for Auth, storage and the phone.
import { fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';

import { createSignedInFake } from '@/auth/testing/signedInFake';
import { fakeServices } from '@/services/testing/fakeServices';

const APP_DIR = './src/app';

let mockFake: ReturnType<typeof fakeServices>;
jest.mock('@/services/realServices', () => ({ realServices: () => mockFake.services }));

beforeEach(async () => {
  mockFake = fakeServices(await createSignedInFake(), { name: 'Alex', timeZone: 'Asia/Tokyo' });
});

async function openSettings() {
  await renderRouter(APP_DIR, { initialUrl: '/settings' });
  await screen.findByText('Reminders on · check-in 20:00');
}

const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));

test('the list shows who you are and what each page holds, then signing out', async () => {
  await openSettings();

  expect(screen.getByText('Alex')).toBeOnTheScreen();
  expect(screen.getByText('Tokyo (Asia)')).toBeOnTheScreen();
  expect(screen.getByText('Name, time zone, rest days')).toBeOnTheScreen();
  expect(screen.getByText('Not paired yet')).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Sign out' })).toBeOnTheScreen();
  // The pages' own settings wait behind their rows.
  expect(screen.queryByLabelText('Your name')).not.toBeOnTheScreen();
  expect(screen.queryByLabelText('Habit reminders')).not.toBeOnTheScreen();
});

test.each([
  ['Profile', '/settings/profile', 'Your name'],
  ['Notifications', '/settings/notifications', 'Habit reminders'],
  ['Partner', '/settings/partner', "Partner's code"],
])('%s opens its page, and Back returns to the list', async (row, path, label) => {
  await openSettings();

  await press(row);
  expect(await screen.findByLabelText(label)).toBeOnTheScreen();
  expect(screen).toHavePathname(path);

  await press('Back to Settings');
  await waitFor(() => expect(screen).toHavePathname('/settings'));
  expect(await screen.findByText('Name, time zone, rest days')).toBeOnTheScreen();
});

test('a summary follows a change made on its page', async () => {
  await openSettings();

  await press('Notifications');
  await fireEvent(screen.getByLabelText('Habit reminders'), 'valueChange', false);
  await press('Back to Settings');

  expect(await screen.findByText('Reminders off')).toBeOnTheScreen();
});

test('signing out from the list goes to sign-in', async () => {
  await openSettings();

  await press('Sign out');

  await waitFor(() => expect(screen).toHavePathname('/sign-in'));
});
