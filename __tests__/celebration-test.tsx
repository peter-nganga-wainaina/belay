// Integration test: finishing something buzzes and shows "+10 XP" (with confetti unless the
// phone asks for less motion), through the real route tree with fakes.
import { fireEvent, renderRouter, screen, waitFor, within } from 'expo-router/testing-library';
import { AccessibilityInfo } from 'react-native';

import { createSignedInFake } from '@/auth/testing/signedInFake';
import { type FakeHaptics } from '@/celebrations/FakeHaptics';
import { fakeServices } from '@/services/testing/fakeServices';
import { localDate } from '@/time/localDate';

const APP_DIR = './src/app';

let mockServices: ReturnType<typeof fakeServices>['services'];
jest.mock('@/services/realServices', () => ({ realServices: () => mockServices }));

let haptics: FakeHaptics;

beforeEach(async () => {
  const fakes = fakeServices(await createSignedInFake());
  mockServices = fakes.services;
  haptics = fakes.haptics;
});

afterEach(() => jest.restoreAllMocks());

const today = () => localDate(new Date(), 'UTC');

async function givenHabit(title: string) {
  await mockServices.habits.add({
    title,
    remindAt: '06:00',
    minutes: null,
    shared: true,
    timesPerWeek: null,
  });
  return (await mockServices.habits.listActive()).find((habit) => habit.title === title)!.id;
}

async function openToday() {
  await renderRouter(APP_DIR);
  await screen.findByLabelText('Up next');
}

const tick = async (title: string) =>
  fireEvent.press(await screen.findByRole('checkbox', { name: title }));

async function expectCelebrated() {
  expect(await screen.findByText('+10 XP')).toBeOnTheScreen();
  expect(haptics.successes).toBe(1);
}

test('ticking a habit buzzes and shows +10 XP', async () => {
  await givenHabit('Stretch');
  await givenHabit('Read');
  await openToday();

  await tick('Read');

  await expectCelebrated();
});

test('the +10 XP floats away after a moment', async () => {
  await givenHabit('Stretch');
  await givenHabit('Read');
  await openToday();
  await tick('Read');
  await screen.findByText('+10 XP');

  await waitFor(() => expect(screen.queryByText('+10 XP')).toBeNull());
});

test('unticking a habit does not celebrate', async () => {
  const id = await givenHabit('Stretch');
  await givenHabit('Read');
  await mockServices.habits.setDoneOn(id, today(), true);
  await openToday();

  await tick('Stretch');

  await waitFor(() => expect(screen.getByRole('checkbox', { name: 'Stretch' })).not.toBeChecked());
  expect(screen.queryByText('+10 XP')).toBeNull();
  expect(haptics.successes).toBe(0);
});

test('finishing a to-do celebrates', async () => {
  await mockServices.tasks.add({ title: 'Call the bank', dueDate: today(), shared: true });
  await openToday();

  await tick('Call the bank');

  await expectCelebrated();
});

test('reopening a finished to-do does not celebrate', async () => {
  const task = await mockServices.tasks.add({
    title: 'Call the bank',
    dueDate: today(),
    shared: true,
  });
  await mockServices.tasks.setDone(task.id, true);
  await givenHabit('Stretch');
  await openToday();

  await tick('Call the bank');

  await waitFor(() =>
    expect(screen.getByRole('checkbox', { name: 'Call the bank' })).not.toBeChecked(),
  );
  expect(screen.queryByText('+10 XP')).toBeNull();
  expect(haptics.successes).toBe(0);
});

test('finishing a goal step on Today celebrates', async () => {
  // Two camps, so this one isn't the summit, which has its own celebration.
  const goal = await mockServices.goals.create({
    title: 'Plan the trip',
    shared: true,
    firstStep: 'Pick dates',
  });
  await mockServices.goals.addStep(goal.id, 'Book flights');
  await openToday();

  await tick('Pick dates');

  await expectCelebrated();
});

test('Done on the Up next card celebrates', async () => {
  await givenHabit('Stretch');
  await openToday();

  await fireEvent.press(
    within(screen.getByLabelText('Up next')).getByRole('button', { name: 'Done' }),
  );

  await expectCelebrated();
});

test('"I did it" on a camp celebrates', async () => {
  const goal = await mockServices.goals.create({
    title: 'Plan the trip',
    shared: true,
    firstStep: 'Pick dates',
  });
  await mockServices.goals.addStep(goal.id, 'Book flights');
  const [step] = (await mockServices.goals.listMine())[0]!.steps;
  await renderRouter(APP_DIR, { initialUrl: `/camp?goalId=${goal.id}&stepId=${step!.id}` });

  await fireEvent.press(await screen.findByRole('button', { name: 'I did it' }));

  await expectCelebrated();
});

test('confetti comes with it, unless the phone asks for less motion', async () => {
  await givenHabit('Stretch');
  await givenHabit('Read');
  await openToday();
  await tick('Read');

  expect(await screen.findByTestId('confetti')).toBeOnTheScreen();
});

test('with reduced motion there is no confetti, but still +10 XP', async () => {
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
  await givenHabit('Stretch');
  await givenHabit('Read');
  await openToday();
  await tick('Read');

  expect(await screen.findByText('+10 XP')).toBeOnTheScreen();
  expect(screen.queryByTestId('confetti')).toBeNull();
});
