// Integration test: a goal's mountain and its camp sheet through the real route tree, with
// fakes for Auth, the profile and storage.
import { fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { AccessibilityInfo } from 'react-native';

import { createSignedInFake } from '@/auth/testing/signedInFake';
import { fakeServices } from '@/services/testing/fakeServices';

const APP_DIR = './src/app';

let mockServices: ReturnType<typeof fakeServices>['services'];
jest.mock('@/services/realServices', () => ({ realServices: () => mockServices }));

beforeEach(async () => {
  mockServices = fakeServices(await createSignedInFake()).services;
});

afterEach(() => jest.restoreAllMocks());

/** Creates a goal with the given camps, the first `doneCount` of them done. */
async function givenGoal(steps: string[], doneCount = 0, title = 'Run a 10k') {
  const [first, ...rest] = steps;
  const goal = await mockServices.goals.create({ title, shared: true, firstStep: first! });
  for (const step of rest) await mockServices.goals.addStep(goal.id, step);
  const created = (await mockServices.goals.listMine()).find((g) => g.id === goal.id);
  for (const step of created!.steps.slice(0, doneCount)) {
    await mockServices.goals.completeStep(step.id);
  }
  return goal.id;
}

async function openMountain(goalId: string) {
  await renderRouter(APP_DIR, { initialUrl: `/goals/${goalId}` });
  await screen.findByRole('header', { name: 'Run a 10k' });
  // Tests have no layout engine, so report the size a phone would.
  await fireEvent(screen.getByTestId('mountain'), 'layout', {
    nativeEvent: { layout: { x: 0, y: 0, width: 340, height: 500 } },
  });
}

const camp = (name: string) =>
  screen.getByRole('button', { name: new RegExp(`^Camp \\d+: ${name}$`) });

async function openCamp(name: string) {
  await fireEvent.press(camp(name));
  await screen.findByRole('header', { name });
}

test('tapping a goal card opens its mountain', async () => {
  await givenGoal(['Buy shoes', 'Run 5k']);
  await renderRouter(APP_DIR, { initialUrl: '/goals' });

  await fireEvent.press(await screen.findByRole('button', { name: /^Goal: Run a 10k/ }));

  expect(await screen.findByRole('header', { name: 'Run a 10k' })).toBeOnTheScreen();
  expect(screen.getByText(/0 of 2 camps/)).toBeOnTheScreen();
});

test('creating a goal opens its mountain', async () => {
  await renderRouter(APP_DIR, { initialUrl: '/add?kind=goal' });
  await fireEvent.changeText(await screen.findByLabelText('What is it?'), 'Learn to swim');
  await fireEvent.changeText(screen.getByLabelText('First small step'), 'Find a pool');

  await fireEvent.press(screen.getByRole('button', { name: 'Add goal' }));

  expect(await screen.findByRole('header', { name: 'Learn to swim' })).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Camp 1: Find a pool' })).toBeOnTheScreen();
});

test('each camp says whether it is done, current or still to come', async () => {
  const goalId = await givenGoal(['Buy shoes', 'Run 5k', 'Run 10k'], 1);
  await openMountain(goalId);

  expect(camp('Buy shoes')).toHaveAccessibilityValue({ text: 'done' });
  expect(camp('Run 5k')).toHaveAccessibilityValue({ text: 'current camp' });
  expect(camp('Run 10k')).toHaveAccessibilityValue({ text: 'not yet' });
});

test('"I did it" on the current camp moves the climb up', async () => {
  const goalId = await givenGoal(['Buy shoes', 'Run 5k']);
  await openMountain(goalId);
  await openCamp('Buy shoes');

  await fireEvent.press(screen.getByRole('button', { name: 'I did it' }));

  expect(await screen.findByText(/1 of 2 camps/)).toBeOnTheScreen();
  await waitFor(() => expect(camp('Run 5k')).toHaveAccessibilityValue({ text: 'current camp' }));
});

test('finishing the last camp reaches the summit', async () => {
  const goalId = await givenGoal(['Buy shoes']);
  await openMountain(goalId);
  await openCamp('Buy shoes');

  await fireEvent.press(screen.getByRole('button', { name: 'I did it' }));

  expect(await screen.findByText('Summit reached')).toBeOnTheScreen();
});

test('a camp still to come says what unlocks it', async () => {
  const goalId = await givenGoal(['Buy shoes', 'Run 5k']);
  await openMountain(goalId);

  await openCamp('Run 5k');

  expect(screen.getByText(/Unlocks after “Buy shoes”/)).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'I did it' })).toBeNull();
});

test('a done camp cannot be moved or removed', async () => {
  const goalId = await givenGoal(['Buy shoes', 'Run 5k'], 1);
  await openMountain(goalId);

  await openCamp('Buy shoes');

  expect(screen.getByText(/Done. Nice./)).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Move higher' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Remove this camp' })).toBeNull();
});

test('a camp can move higher, and the sheet follows it', async () => {
  const goalId = await givenGoal(['Buy shoes', 'Run 5k', 'Run 10k']);
  await openMountain(goalId);
  await openCamp('Buy shoes');

  await fireEvent.press(screen.getByRole('button', { name: 'Move higher' }));

  expect(await screen.findByText(/Camp 2 of 3/)).toBeOnTheScreen();
  const [goal] = await mockServices.goals.listMine();
  expect(goal!.steps.map((step) => step.title)).toEqual(['Run 5k', 'Buy shoes', 'Run 10k']);
});

test('the current camp cannot move lower', async () => {
  const goalId = await givenGoal(['Buy shoes', 'Run 5k'], 1);
  await openMountain(goalId);

  await openCamp('Run 5k');

  expect(screen.getByRole('button', { name: 'Move lower' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Move higher' })).toBeDisabled();
});

test('removing a camp takes it off the mountain', async () => {
  const goalId = await givenGoal(['Buy shoes', 'Run 5k']);
  await openMountain(goalId);
  await openCamp('Run 5k');

  await fireEvent.press(screen.getByRole('button', { name: 'Remove this camp' }));

  expect(await screen.findByText(/0 of 1 camps/)).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: /Run 5k/ })).toBeNull();
});

test('the only camp cannot be removed', async () => {
  const goalId = await givenGoal(['Buy shoes']);
  await openMountain(goalId);

  await openCamp('Buy shoes');

  expect(screen.queryByRole('button', { name: 'Remove this camp' })).toBeNull();
});

test('"Add a camp" opens the add sheet for this goal', async () => {
  await givenGoal(['Pick dates'], 0, 'Plan a trip');
  const other = await givenGoal(['Buy shoes']);
  await openMountain(other);

  await fireEvent.press(screen.getByRole('button', { name: 'Add a camp' }));

  expect(await screen.findByRole('tab', { name: 'Goal step', selected: true })).toBeOnTheScreen();
  expect(screen.getByRole('radio', { name: 'Run a 10k', checked: true })).toBeOnTheScreen();
  expect(screen.getByRole('radio', { name: /^Next camp, before “Buy shoes”/ })).toBeOnTheScreen();
});

test('a camp can be renamed from its sheet, and the sheet shows the new name', async () => {
  await openMountain(await givenGoal(['Buy shoes', 'Run 5k']));
  await openCamp('Run 5k');

  await fireEvent.press(screen.getByRole('button', { name: 'Rename camp' }));
  await fireEvent.changeText(screen.getByLabelText('Camp name'), 'Run 5k without stopping');
  await fireEvent.press(screen.getByRole('button', { name: 'Save name' }));

  expect(await screen.findByRole('header', { name: 'Run 5k without stopping' })).toBeOnTheScreen();
  const [goal] = await mockServices.goals.listMine();
  expect(goal!.steps.map((step) => step.title)).toEqual(['Buy shoes', 'Run 5k without stopping']);
});

test('a camp cannot be renamed to a blank name', async () => {
  await openMountain(await givenGoal(['Buy shoes', 'Run 5k']));
  await openCamp('Run 5k');

  await fireEvent.press(screen.getByRole('button', { name: 'Rename camp' }));
  await fireEvent.changeText(screen.getByLabelText('Camp name'), ' ');

  expect(screen.getByRole('button', { name: 'Save name' })).toBeDisabled();
});

test('cancelling a rename keeps the camp’s name', async () => {
  await openMountain(await givenGoal(['Buy shoes', 'Run 5k']));
  await openCamp('Run 5k');

  await fireEvent.press(screen.getByRole('button', { name: 'Rename camp' }));
  await fireEvent.changeText(screen.getByLabelText('Camp name'), 'Something else');
  await fireEvent.press(screen.getByRole('button', { name: 'Cancel' }));

  expect(screen.queryByLabelText('Camp name')).toBeNull();
  expect(screen.getByRole('header', { name: 'Run 5k' })).toBeOnTheScreen();
  const [goal] = await mockServices.goals.listMine();
  expect(goal!.steps.map((step) => step.title)).toEqual(['Buy shoes', 'Run 5k']);
});

test('a goal that is not there says so', async () => {
  await renderRouter(APP_DIR, { initialUrl: '/goals/missing' });

  expect(await screen.findByText(/isn't here/)).toBeOnTheScreen();
});

test('a finished goal can take a new camp, which reopens the climb', async () => {
  const goalId = await givenGoal(['Buy shoes'], 1);
  await openMountain(goalId);
  await fireEvent.press(screen.getByRole('button', { name: 'Add a camp' }));
  await fireEvent.changeText(await screen.findByLabelText('What is it?'), 'Run a half marathon');

  await fireEvent.press(screen.getByRole('button', { name: 'Add step' }));

  expect(await screen.findByText(/1 of 2 camps/)).toBeOnTheScreen();
  expect(screen.getByText('Summit')).toBeOnTheScreen();
});

describe('celebrating a finished camp', () => {
  test('confetti bursts once the hiker reaches the next camp', async () => {
    const goalId = await givenGoal(['Buy shoes', 'Run 5k']);
    await openMountain(goalId);
    await openCamp('Buy shoes');

    await fireEvent.press(screen.getByRole('button', { name: 'I did it' }));

    expect(await screen.findByTestId('confetti', {}, { timeout: 3000 })).toBeOnTheScreen();
  });

  test('with less motion asked for, there is no confetti', async () => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
    const goalId = await givenGoal(['Buy shoes', 'Run 5k']);
    await openMountain(goalId);
    await openCamp('Buy shoes');

    await fireEvent.press(screen.getByRole('button', { name: 'I did it' }));
    await screen.findByText(/1 of 2 camps/);

    await expect(screen.findByTestId('confetti', {}, { timeout: 3000 })).rejects.toThrow();
  });
});
