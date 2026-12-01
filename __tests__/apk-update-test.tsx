// Integration test: when a newer Android build is out, Today offers it, through the real route
// tree with fakes.
import { fireEvent, renderRouter, screen, waitFor, within } from 'expo-router/testing-library';
import { Linking } from 'react-native';

import { createSignedInFake } from '@/auth/testing/signedInFake';
import { type FakeAppUpdates } from '@/release/FakeAppUpdates';
import { fakeServices } from '@/services/testing/fakeServices';

const APP_DIR = './src/app';
const APK = 'https://example.com/releases/download/v1.2.0/belay.apk';

let mockServices: ReturnType<typeof fakeServices>['services'];
jest.mock('@/services/realServices', () => ({ realServices: () => mockServices }));

let appUpdates: FakeAppUpdates;

beforeEach(async () => {
  const fakes = fakeServices(await createSignedInFake());
  mockServices = fakes.services;
  appUpdates = fakes.appUpdates;
});

afterEach(() => jest.restoreAllMocks());

async function openToday() {
  await renderRouter(APP_DIR);
  await screen.findByText('Your day is open');
}

test('a newer build is offered on Today with its version', async () => {
  appUpdates.available = { version: '1.2.0', downloadUrl: APK };

  await openToday();

  const banner = await screen.findByLabelText('App update');
  expect(within(banner).getByText(/1\.2\.0/)).toBeOnTheScreen();
});

test('Update opens the download', async () => {
  const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
  appUpdates.available = { version: '1.2.0', downloadUrl: APK };
  await openToday();

  await fireEvent.press(await screen.findByRole('button', { name: 'Update' }));

  expect(openURL).toHaveBeenCalledWith(APK);
});

test('Later puts the offer away', async () => {
  appUpdates.available = { version: '1.2.0', downloadUrl: APK };
  await openToday();

  await fireEvent.press(await screen.findByRole('button', { name: 'Later' }));

  await waitFor(() => expect(screen.queryByLabelText('App update')).toBeNull());
});

test('with no newer build there is nothing to offer', async () => {
  await openToday();

  expect(screen.queryByLabelText('App update')).toBeNull();
});
