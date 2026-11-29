// Integration test: adding habits and marking them done through the real route tree, with
// fakes for Auth, the profile and storage.
import { fireEvent, renderRouter, screen, within } from 'expo-router/testing-library';

import { createSignedInFake } from '@/auth/testing/signedInFake';
import { continuePastStreakScreen } from '@/celebrations/testing/continuePastStreakScreen';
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
  if (options.time) await setReminderTime(options.time);
  if (options.minutes) await fireEvent.press(screen.getByRole('radio', { name: options.minutes }));
  // A time inside quiet hours (10pm to 7am by default) asks to be confirmed first.
  const confirm = screen.queryByLabelText('Remind me anyway');
  if (confirm) await fireEvent(confirm, 'valueChange', true);
  await fireEvent.press(screen.getByRole('button', { name: 'Add habit' }));
  await screen.findByRole('checkbox', { name: title });
}

/** Steps the reminder's hour and minutes until they read `time` ("HH:MM"). */
async function setReminderTime(time: string) {
  const [hour, minute] = time.split(':');
  for (const [part, target] of [
    ['hour', hour],
    ['minutes', minute],
  ] as const) {
    for (
      let taps = 0;
      screen.getByLabelText(`Reminder ${part}`).props.children !== target;
      taps++
    ) {
      if (taps > 24) throw new Error(`Couldn't step the reminder ${part} to ${target}`);
      await fireEvent.press(screen.getByRole('button', { name: `Later reminder ${part}` }));
    }
  }
}

const rowOf = (title: string) => screen.getByRole('checkbox', { name: title }).parent!.parent!;
const findRowOf = async (title: string) =>
  (await screen.findByRole('checkbox', { name: title })).parent!.parent!;

test('an added habit appears under Every day with its time and length', async () => {
  await openToday();
  await addHabit('Read', { time: '07:00', minutes: '30 min' });

  expect(screen.getByRole('header', { name: 'Every day' })).toBeOnTheScreen();
  expect(within(rowOf('Read')).getByText('07:00 · 30 min')).toBeOnTheScreen();
});

test('the reminder can be any five-minute time of day', async () => {
  await openToday();
  await addHabit('Read', { time: '06:45' });

  expect(within(rowOf('Read')).getByText('06:45')).toBeOnTheScreen();
});

test('the reminder starts at 19:00 and can be stepped back', async () => {
  await openToday();
  await fireEvent.press(screen.getByRole('button', { name: 'Add something' }));
  await fireEvent.press(await screen.findByRole('tab', { name: 'Habit' }));
  await fireEvent.changeText(screen.getByLabelText('What is it?'), 'Read');

  await fireEvent.press(screen.getByRole('button', { name: 'Earlier reminder hour' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Earlier reminder minutes' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Add habit' }));

  expect(within(await findRowOf('Read')).getByText('18:55')).toBeOnTheScreen();
});

test('a length beyond the chips can be set with Other', async () => {
  await openToday();
  await fireEvent.press(screen.getByRole('button', { name: 'Add something' }));
  await fireEvent.press(await screen.findByRole('tab', { name: 'Habit' }));
  await fireEvent.changeText(screen.getByLabelText('What is it?'), 'Hike');

  await fireEvent.press(screen.getByRole('radio', { name: 'Other' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Longer length hours' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Longer length hours' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Add habit' }));

  expect(within(await findRowOf('Hike')).getByText('19:00 · 2 hr 30')).toBeOnTheScreen();
});

test('habits are listed in reminder-time order', async () => {
  await openToday();
  await addHabit('Evening walk', { time: '20:00' });
  await addHabit('Morning stretch', { time: '06:00' });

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
  await continuePastStreakScreen();
  await screen.findByText('1 of 1 done');

  await fireEvent.press(screen.getByRole('checkbox', { name: 'Read' }));

  expect(await screen.findByText('0 of 1 done')).toBeOnTheScreen();
});

test("marking done is saved for the owner's today", async () => {
  await openToday();
  await addHabit('Read');

  await fireEvent.press(screen.getByRole('checkbox', { name: 'Read' }));
  await continuePastStreakScreen();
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
