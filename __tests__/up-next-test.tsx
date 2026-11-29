// Integration test: Today's Up next card through the real route tree, with fakes for Auth,
// the profile and storage.
import { fireEvent, renderRouter, screen, within } from 'expo-router/testing-library';

import { createSignedInFake } from '@/auth/testing/signedInFake';
import { continuePastStreakScreen } from '@/celebrations/testing/continuePastStreakScreen';
import { fakeServices } from '@/services/testing/fakeServices';
import { localDate } from '@/time/localDate';

const APP_DIR = './src/app';

let mockServices: ReturnType<typeof fakeServices>['services'];
jest.mock('@/services/realServices', () => ({ realServices: () => mockServices }));

beforeEach(async () => {
  mockServices = fakeServices(await createSignedInFake()).services;
});

const today = () => localDate(new Date(), 'UTC');

async function givenHabit(title: string, remindAt = '07:00') {
  await mockServices.habits.add({
    title,
    remindAt,
    minutes: null,
    shared: true,
    timesPerWeek: null,
  });
}

async function givenTask(title: string) {
  await mockServices.tasks.add({ title, dueDate: today(), shared: true });
}

async function openToday() {
  await renderRouter(APP_DIR);
  await screen.findByRole('header', { name: 'Today' });
}

const card = () => screen.getByLabelText('Up next');

async function expectUpNext(title: string) {
  expect(await within(await screen.findByLabelText('Up next')).findByText(title)).toBeOnTheScreen();
}

test('Today opens on the first thing to do, saying what kind it is', async () => {
  await givenTask('Call the bank');
  await givenHabit('Read', '20:00');
  await givenHabit('Stretch', '06:00');

  await openToday();

  await expectUpNext('Stretch');
  expect(within(card()).getByText(/Daily habit/)).toBeOnTheScreen();
  expect(within(card()).getByText('Just this one. 2 more after it.')).toBeOnTheScreen();
});

test('"Not now" moves on to the next thing', async () => {
  await givenHabit('Stretch', '06:00');
  await givenTask('Call the bank');
  await openToday();
  await expectUpNext('Stretch');

  await fireEvent.press(within(card()).getByRole('button', { name: 'Not now' }));

  await expectUpNext('Call the bank');
  expect(within(card()).getByText(/To do/)).toBeOnTheScreen();
});

test('"Not now" on the last thing comes back round to the first', async () => {
  await givenHabit('Stretch', '06:00');
  await givenTask('Call the bank');
  await openToday();
  await expectUpNext('Stretch');

  await fireEvent.press(within(card()).getByRole('button', { name: 'Not now' }));
  await expectUpNext('Call the bank');
  await fireEvent.press(within(card()).getByRole('button', { name: 'Not now' }));

  await expectUpNext('Stretch');
});

test('"Done" on a habit marks it done today and moves on', async () => {
  await givenHabit('Stretch', '06:00');
  await givenTask('Call the bank');
  await openToday();
  await expectUpNext('Stretch');

  await fireEvent.press(within(card()).getByRole('button', { name: 'Done' }));
  await continuePastStreakScreen();

  await expectUpNext('Call the bank');
  expect(screen.getByRole('checkbox', { name: 'Stretch' })).toBeChecked();
});

test('"Done" on a goal step completes it and offers the next step', async () => {
  const goal = await mockServices.goals.create({
    title: 'Run a 10k',
    shared: true,
    firstStep: 'Buy shoes',
  });
  await mockServices.goals.addStep(goal.id, 'Run 5k');
  await openToday();
  await expectUpNext('Buy shoes');
  expect(within(card()).getByText('Step 1 of 2 · Run a 10k')).toBeOnTheScreen();

  await fireEvent.press(within(card()).getByRole('button', { name: 'Done' }));

  await expectUpNext('Run 5k');
});

test('"Done" on a to-do checks it off', async () => {
  await givenTask('Call the bank');
  await openToday();
  await expectUpNext('Call the bank');

  await fireEvent.press(within(card()).getByRole('button', { name: 'Done' }));

  expect(await screen.findByText('All clear for today')).toBeOnTheScreen();
  expect(screen.getByRole('checkbox', { name: 'Call the bank' })).toBeChecked();
});

test('with nothing on the list yet, there is no card', async () => {
  await openToday();

  expect(await screen.findByText(/Nothing on your list yet/)).toBeOnTheScreen();
  expect(screen.queryByLabelText('Up next')).toBeNull();
  expect(screen.queryByText('All clear for today')).toBeNull();
});
