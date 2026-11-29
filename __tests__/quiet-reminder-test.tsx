// Integration test: a habit reminder set inside quiet hours is confirmed before it is saved,
// through the real route tree, with fakes for Auth and storage.
import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import { createSignedInFake } from '@/auth/testing/signedInFake';
import { fakeServices } from '@/services/testing/fakeServices';

const APP_DIR = './src/app';

let mockServices: ReturnType<typeof fakeServices>['services'];
jest.mock('@/services/realServices', () => ({ realServices: () => mockServices }));

beforeEach(async () => {
  mockServices = fakeServices(await createSignedInFake()).services;
});

const QUIET_NOTE = '23:00 is in your quiet hours (22:00–07:00).';

/** Opens the add sheet on Habit, named Read, with the reminder stepped to 23:00. */
async function addLateHabit() {
  await renderRouter(APP_DIR, { initialUrl: '/add?kind=habit' });
  await fireEvent.changeText(await screen.findByLabelText('What is it?'), 'Read');
  for (let hour = 19; hour < 23; hour++) {
    await fireEvent.press(screen.getByRole('button', { name: 'Later reminder hour' }));
  }
}

test('a reminder inside quiet hours asks to be confirmed before the habit is added', async () => {
  await addLateHabit();

  expect(await screen.findByText(QUIET_NOTE)).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Add habit' })).toBeDisabled();
});

test('once confirmed, the habit is added with that reminder', async () => {
  await addLateHabit();

  await fireEvent(await screen.findByLabelText('Remind me anyway'), 'valueChange', true);
  await fireEvent.press(screen.getByRole('button', { name: 'Add habit' }));

  await screen.findByRole('header', { name: 'Today' });
  expect((await mockServices.habits.listActive())[0].remindAt).toBe('23:00');
});

test('moving the time after confirming asks again', async () => {
  await addLateHabit();
  await fireEvent(await screen.findByLabelText('Remind me anyway'), 'valueChange', true);

  await fireEvent.press(screen.getByRole('button', { name: 'Later reminder minutes' }));

  expect(screen.getByLabelText('Remind me anyway').props.value).toBe(false);
  expect(screen.getByRole('button', { name: 'Add habit' })).toBeDisabled();
});

test('a reminder outside quiet hours needs no confirming', async () => {
  await renderRouter(APP_DIR, { initialUrl: '/add?kind=habit' });
  await fireEvent.changeText(await screen.findByLabelText('What is it?'), 'Read');

  expect(screen.queryByLabelText('Remind me anyway')).not.toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Add habit' })).toBeEnabled();
});

test('with reminders off, nothing needs confirming', async () => {
  await mockServices.notificationSettings.updateMine({ remindersOn: false });

  await addLateHabit();

  expect(screen.queryByText(QUIET_NOTE)).not.toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Add habit' })).toBeEnabled();
});

test('editing a habit into quiet hours asks to be confirmed too', async () => {
  await mockServices.habits.add({
    title: 'Read',
    minutes: null,
    remindAt: '22:30',
    shared: false,
    timesPerWeek: null,
  });
  await renderRouter(APP_DIR);
  await fireEvent.press(await screen.findByRole('button', { name: 'Edit Read' }));

  expect(await screen.findByText('22:30 is in your quiet hours (22:00–07:00).')).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Save changes' })).toBeDisabled();
});
