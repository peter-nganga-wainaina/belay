// Integration test: the streak pill, the flame strip and the streak sheet on Today, through
// the real route tree with fakes for Auth, the profile and storage.
import { router } from 'expo-router';
import { act, fireEvent, renderRouter, screen, within } from 'expo-router/testing-library';

import { createSignedInFake } from '@/auth/testing/signedInFake';
import { continuePastStreakScreen } from '@/celebrations/testing/continuePastStreakScreen';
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

async function openTodayWithHabit(title: string) {
  await mockServices.habits.add({
    title,
    minutes: null,
    remindAt: '07:00',
    shared: true,
    timesPerWeek: null,
  });
  await renderRouter(APP_DIR);
  await screen.findByRole('checkbox', { name: title });
}

test('a new user sees a streak of zero', async () => {
  await renderRouter(APP_DIR);

  expect(await screen.findByRole('button', { name: '0 day streak' })).toBeOnTheScreen();
});

test('finishing every habit today adds a day to the streak', async () => {
  await openTodayWithHabit('Read');

  await fireEvent.press(screen.getByRole('checkbox', { name: 'Read' }));
  await continuePastStreakScreen();

  expect(await screen.findByRole('button', { name: '1 day streak' })).toBeOnTheScreen();
});

test('the flame strip ends with today, lit once every habit is done', async () => {
  await openTodayWithHabit('Read');
  const strip = await screen.findByLabelText('This week');
  expect(within(strip).getByLabelText('Today: not done yet')).toBeOnTheScreen();

  await fireEvent.press(screen.getByRole('checkbox', { name: 'Read' }));
  await continuePastStreakScreen();

  expect(await within(strip).findByLabelText('Today: all habits done')).toBeOnTheScreen();
});

test('the pill opens a sheet explaining rest days', async () => {
  await renderRouter(APP_DIR);

  await fireEvent.press(await screen.findByRole('button', { name: '0 day streak' }));

  expect(await screen.findByRole('header', { name: '0 day streak' })).toBeOnTheScreen();
  expect(screen.getByText(/1 rest day left this week/)).toBeOnTheScreen();
});

test('the sheet shows the XP earned so far', async () => {
  await openTodayWithHabit('Read');
  await fireEvent.press(screen.getByRole('checkbox', { name: 'Read' }));
  await continuePastStreakScreen();
  await screen.findByRole('button', { name: '1 day streak' });

  await fireEvent.press(screen.getByRole('button', { name: '1 day streak' }));

  expect(await screen.findByText('10 XP earned so far')).toBeOnTheScreen();
});

test('the XP is up to date each time the sheet opens', async () => {
  await openTodayWithHabit('Read');
  await fireEvent.press(screen.getByRole('button', { name: '0 day streak' }));
  await screen.findByText('0 XP earned so far');
  await act(() => router.back());
  await fireEvent.press(await screen.findByRole('checkbox', { name: 'Read' }));
  await continuePastStreakScreen();
  await screen.findByRole('button', { name: '1 day streak' });

  await fireEvent.press(screen.getByRole('button', { name: '1 day streak' }));

  expect(await screen.findByText('10 XP earned so far')).toBeOnTheScreen();
});
