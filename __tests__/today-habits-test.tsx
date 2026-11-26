// Integration test: adding habits and marking them done through the real route tree, with
// fakes for Auth, the profile and storage.
import { fireEvent, renderRouter, screen, within } from 'expo-router/testing-library';

import { createSignedInFake } from '@/auth/testing/signedInFake';
import { fakeServices } from '@/services/testing/fakeServices';
import { localDate } from '@/time/localDate';

const APP_DIR = './src/app';

let mockServices: ReturnType<typeof fakeServices>['services'];
jest.mock('@/services/realServices', () => ({ realServices: () => mockServices }));

beforeEach(async () => {
  mockServices = fakeServices(await createSignedInFake(), {
    name: 'Alex',
    timeZone: 'UTC',
  }).services;
});

async function openToday() {
  await renderRouter(APP_DIR);
  await screen.findByRole('header', { name: 'Today' });
}

async function addHabit(title: string, options: { time?: string; minutes?: string } = {}) {
  await fireEvent.press(screen.getByRole('button', { name: 'Add something' }));
  await fireEvent.press(await screen.findByRole('tab', { name: 'Habit' }));
  await fireEvent.changeText(screen.getByLabelText('What is it?'), title);
  if (options.time) await fireEvent.press(screen.getByRole('radio', { name: options.time }));
  if (options.minutes) await fireEvent.press(screen.getByRole('radio', { name: options.minutes }));
  await fireEvent.press(screen.getByRole('button', { name: 'Add habit' }));
  await screen.findByRole('checkbox', { name: title });
}

const rowOf = (title: string) => screen.getByRole('checkbox', { name: title }).parent!.parent!;

test('an added habit appears under Every day with its time and length', async () => {
  await openToday();
  await addHabit('Read', { time: '7:00 am', minutes: '20 min' });

  expect(screen.getByRole('header', { name: 'Every day' })).toBeOnTheScreen();
  expect(within(rowOf('Read')).getByText('7:00 am · 20 min')).toBeOnTheScreen();
});

test('habits are listed in reminder-time order', async () => {
  await openToday();
  await addHabit('Evening walk', { time: '8:00 pm' });
  await addHabit('Morning stretch', { time: '6:00 am' });

  const titles = screen.getAllByRole('checkbox').map((box) => box.props.accessibilityLabel);
  expect(titles).toEqual(['Morning stretch', 'Evening walk']);
});

test('marking a habit done fills the ring and the count', async () => {
  await openToday();
  await addHabit('Read');
  await addHabit('Stretch');

  await fireEvent.press(screen.getByRole('checkbox', { name: 'Read' }));

  expect(await screen.findByText('1 of 2 done')).toBeOnTheScreen();
  expect(screen.getByLabelText('1 of 2 habits done today')).toBeOnTheScreen();
  expect(screen.getByRole('checkbox', { name: 'Read' })).toBeChecked();
});

test('marking it not done again empties the ring', async () => {
  await openToday();
  await addHabit('Read');
  await fireEvent.press(screen.getByRole('checkbox', { name: 'Read' }));
  await screen.findByText('1 of 1 done');

  await fireEvent.press(screen.getByRole('checkbox', { name: 'Read' }));

  expect(await screen.findByText('0 of 1 done')).toBeOnTheScreen();
});

test("marking done is saved for the owner's today", async () => {
  await openToday();
  await addHabit('Read');

  await fireEvent.press(screen.getByRole('checkbox', { name: 'Read' }));
  await screen.findByText('1 of 1 done');

  const today = localDate(new Date(), 'UTC');
  expect(await mockServices.habits.listLogsSince(today)).toEqual([
    { habitId: expect.any(String), day: today },
  ]);
});

test('a sheet opened from a link goes to Today after adding', async () => {
  await renderRouter(APP_DIR, { initialUrl: '/add' });
  await fireEvent.changeText(await screen.findByLabelText('What is it?'), 'Call the bank');

  await fireEvent.press(screen.getByRole('button', { name: 'Add to-do' }));

  expect(await screen.findByRole('checkbox', { name: 'Call the bank' })).toBeOnTheScreen();
  expect(screen).toHavePathname('/');
});

describe('when the profile cannot be loaded', () => {
  test('the add sheet says so instead of loading forever', async () => {
    mockServices.profile.getMine = () => Promise.reject(new Error('offline'));

    await renderRouter(APP_DIR, { initialUrl: '/add' });

    expect(
      await screen.findByText(/Couldn't load your details/, {}, { timeout: 15_000 }),
    ).toBeOnTheScreen();
  }, 20_000);
});
