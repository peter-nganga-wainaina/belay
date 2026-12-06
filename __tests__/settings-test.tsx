// Integration test: changing name, time zone and rest days in Settings through the real route
// tree, with fakes for Auth, the profile and storage.
import { fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';

import { createSignedInFake } from '@/auth/testing/signedInFake';
import { fakeServices } from '@/services/testing/fakeServices';

const APP_DIR = './src/app';

let mockServices: ReturnType<typeof fakeServices>['services'];
jest.mock('@/services/realServices', () => ({ realServices: () => mockServices }));

beforeEach(async () => {
  mockServices = fakeServices(await createSignedInFake(), {
    name: 'Alex',
    timeZone: 'UTC',
  }).services;
});

async function openSettings() {
  await renderRouter(APP_DIR, { initialUrl: '/settings/profile' });
  await screen.findByLabelText('Your name');
}

test('Settings shows the current name, time zone and rest days', async () => {
  await openSettings();

  expect(screen.getByLabelText('Your name').props.value).toBe('Alex');
  expect(screen.getByText('UTC')).toBeOnTheScreen();
  expect(screen.getByRole('radio', { name: '1' })).toBeChecked();
});

test('a new name is saved and greets the user on Today', async () => {
  await openSettings();

  await fireEvent.changeText(screen.getByLabelText('Your name'), 'Sam');
  await fireEvent.press(screen.getByRole('button', { name: 'Save name' }));
  await screen.findByText('Saved');

  await fireEvent.press(screen.getByRole('tab', { name: 'Today' }));
  expect(await screen.findByText(/Hi Sam/)).toBeOnTheScreen();
});

test('a blank name cannot be saved', async () => {
  await openSettings();

  await fireEvent.changeText(screen.getByLabelText('Your name'), '   ');

  expect(screen.getByRole('button', { name: 'Save name' })).toBeDisabled();
});

test('a time zone can be found by city and chosen', async () => {
  await openSettings();

  await fireEvent.press(screen.getByRole('button', { name: 'Change time zone' }));
  await fireEvent.changeText(screen.getByLabelText('Find a city'), 'tokyo');
  await fireEvent.press(await screen.findByRole('button', { name: 'Tokyo (Asia)' }));

  expect(await screen.findByText('Tokyo (Asia)')).toBeOnTheScreen();
  expect((await mockServices.profile.getMine()).timeZone).toBe('Asia/Tokyo');
});

test('choosing rest days changes what the streak allows this week', async () => {
  await openSettings();

  await fireEvent.press(screen.getByRole('radio', { name: '3' }));
  await waitFor(() => expect(screen.getByRole('radio', { name: '3' })).toBeChecked());
  expect((await mockServices.profile.getMine()).restDaysPerWeek).toBe(3);

  expect((await mockServices.streaks.refresh()).restDaysLeft).toBe(3);
});
