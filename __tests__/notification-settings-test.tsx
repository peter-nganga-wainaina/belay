// Integration test: the Notifications section of Settings through the real route tree, with
// fakes for Auth and storage.
import { fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';

import { createSignedInFake } from '@/auth/testing/signedInFake';
import { FakeLocalReminders } from '@/notifications/FakeLocalReminders';
import { fakeServices } from '@/services/testing/fakeServices';

const APP_DIR = './src/app';

let mockServices: ReturnType<typeof fakeServices>['services'];
jest.mock('@/services/realServices', () => ({ realServices: () => mockServices }));

beforeEach(async () => {
  mockServices = fakeServices(await createSignedInFake()).services;
});

async function openSettings() {
  await renderRouter(APP_DIR, { initialUrl: '/settings/notifications' });
  await screen.findByLabelText('Habit reminders');
}

const press = (name: string, times = 1) =>
  Array.from({ length: times }).reduce<Promise<unknown>>(
    (previous) => previous.then(() => fireEvent.press(screen.getByRole('button', { name }))),
    Promise.resolve(),
  );

test('a new user has reminders on, an 8pm check-in and quiet hours from 10pm to 7am', async () => {
  await openSettings();

  expect(screen.getByLabelText('Habit reminders').props.value).toBe(true);
  expect(screen.getByLabelText('Check-in hour')).toHaveTextContent('20');
  expect(screen.getByLabelText('Check-in minutes')).toHaveTextContent('00');
  expect(screen.getByLabelText('Quiet from hour')).toHaveTextContent('22');
  expect(screen.getByLabelText('Quiet until hour')).toHaveTextContent('07');
});

test('reminders can be turned off, which hides the check-in time', async () => {
  await openSettings();

  await fireEvent(screen.getByLabelText('Habit reminders'), 'valueChange', false);

  await waitFor(() => expect(screen.queryByLabelText('Check-in hour')).not.toBeOnTheScreen());
  expect((await mockServices.notificationSettings.getMine()).remindersOn).toBe(false);
});

test('a new check-in time and quiet hours are saved together', async () => {
  await openSettings();

  await press('Later check-in hour');
  await press('Earlier quiet from hour');
  await press('Later quiet until minutes', 6);
  await press('Save times');

  await screen.findByText('Saved');
  expect(await mockServices.notificationSettings.getMine()).toEqual({
    remindersOn: true,
    checkInAt: '21:00',
    quietHours: { start: '21:00', end: '07:30' },
  });
});

test('Save times is only offered once a time has changed', async () => {
  await openSettings();

  expect(screen.getByRole('button', { name: 'Save times' })).toBeDisabled();
});

test('quiet hours that start when they end cannot be saved', async () => {
  await openSettings();

  await press('Later quiet from hour', 9);

  expect(
    screen.getByText('Quiet hours need to start and end at different times.'),
  ).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Save times' })).toBeDisabled();
});

test("when the phone has Belay's notifications turned off, Settings says how to turn them on", async () => {
  mockServices.reminders = new FakeLocalReminders('denied');

  await openSettings();

  expect(
    await screen.findByText(
      "Notifications are off for Belay on this phone. Turn them on in your phone's settings to get reminders.",
    ),
  ).toBeOnTheScreen();
});

test('with notifications allowed, there is no such note', async () => {
  await openSettings();

  expect(screen.queryByText(/Notifications are off/)).not.toBeOnTheScreen();
});

describe('the test reminder', () => {
  test('sends one a minute from now and says what to check if it does not come', async () => {
    const reminders = new FakeLocalReminders('granted');
    mockServices.reminders = reminders;
    await openSettings();

    await press('Send a test reminder');

    expect(await screen.findByText(/On its way/)).toBeOnTheScreen();
    expect(reminders.tests).toHaveLength(1);
    const [test] = reminders.tests;
    expect(test.at.getTime() - Date.now()).toBeGreaterThan(50_000);
    expect(test.at.getTime() - Date.now()).toBeLessThanOrEqual(60_000);
  });

  test('asks for permission the first time, and says when notifications are off', async () => {
    const reminders = new FakeLocalReminders('undetermined', 'denied');
    mockServices.reminders = reminders;
    await openSettings();

    await press('Send a test reminder');

    expect(await screen.findByText(/so the test can.t come/)).toBeOnTheScreen();
    expect(reminders.timesAsked).toBe(1);
    expect(reminders.tests).toEqual([]);
  });

  test('a test that fails to send says so', async () => {
    const reminders = new FakeLocalReminders('granted');
    reminders.failNextTest = true;
    mockServices.reminders = reminders;
    await openSettings();

    await press('Send a test reminder');

    expect(await screen.findByText("Couldn't send the test. Try again.")).toBeOnTheScreen();
  });
});
