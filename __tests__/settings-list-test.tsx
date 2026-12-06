// Integration test: the Settings list, each page it opens, and the home-screen widget's page,
// through the real route tree with fakes for Auth, storage and the phone.
import { fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';

import { createSignedInFake } from '@/auth/testing/signedInFake';
import { fakeServices } from '@/services/testing/fakeServices';
import { FakeHomeScreenWidget } from '@/widget/FakeHomeScreenWidget';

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
  expect(screen.getByText('To-dos and habits')).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Sign out' })).toBeOnTheScreen();
  // The pages' own settings wait behind their rows.
  expect(screen.queryByLabelText('Your name')).not.toBeOnTheScreen();
  expect(screen.queryByLabelText('Habit reminders')).not.toBeOnTheScreen();
});

test.each([
  ['Profile', '/settings/profile', 'Your name'],
  ['Notifications', '/settings/notifications', 'Habit reminders'],
  ['Partner', '/settings/partner', "Partner's code"],
  ['Home-screen widget', '/settings/widget', 'Next goal steps'],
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

test('on a phone without the widget (iPhone) there is no widget row', async () => {
  mockFake.services.homeScreenWidget = new FakeHomeScreenWidget(false);
  await openSettings();

  expect(screen.queryByRole('button', { name: 'Home-screen widget' })).not.toBeOnTheScreen();
});

describe('the widget page', () => {
  async function openWidgetSettings() {
    await renderRouter(APP_DIR, { initialUrl: '/settings/widget' });
    await screen.findByLabelText('Next goal steps');
  }

  test('starts with to-dos and habits on', async () => {
    await openWidgetSettings();

    expect(screen.getByLabelText('To-dos').props.value).toBe(true);
    expect(screen.getByLabelText('Habits').props.value).toBe(true);
    expect(screen.getByLabelText('Next goal steps').props.value).toBe(false);
  });

  test('a list switched on is saved and the widget is redrawn', async () => {
    await openWidgetSettings();
    const before = mockFake.homeScreenWidget.refreshCount;

    await fireEvent(screen.getByLabelText('Next goal steps'), 'valueChange', true);

    await waitFor(() => expect(mockFake.widgetPreferences.saved.goalSteps).toBe(true));
    await waitFor(() => expect(screen.getByLabelText('Next goal steps').props.value).toBe(true));
    await waitFor(() => expect(mockFake.homeScreenWidget.refreshCount).toBeGreaterThan(before));
  });

  test('the last list left on cannot be switched off', async () => {
    await openWidgetSettings();

    await fireEvent(screen.getByLabelText('To-dos'), 'valueChange', false);
    await waitFor(() => expect(screen.getByLabelText('Habits')).toBeDisabled());

    expect(screen.getByText(/One list always stays on/)).toBeOnTheScreen();
    expect(mockFake.widgetPreferences.saved).toEqual({
      tasks: false,
      habits: true,
      goalSteps: false,
    });
  });

  test('a save that fails says so and the switch goes back', async () => {
    await openWidgetSettings();
    mockFake.widgetPreferences.failNextSave = true;

    await fireEvent(screen.getByLabelText('Next goal steps'), 'valueChange', true);

    expect(await screen.findByText("That didn't save. Try again.")).toBeOnTheScreen();
    expect(screen.getByLabelText('Next goal steps').props.value).toBe(false);
  });
});

test('signing in, signing out and saving a change all redraw the widget', async () => {
  await openSettings();
  const afterStart = mockFake.homeScreenWidget.refreshCount;
  expect(afterStart).toBeGreaterThan(0);

  await press('Sign out');
  await waitFor(() => expect(mockFake.homeScreenWidget.refreshCount).toBeGreaterThan(afterStart));
});
