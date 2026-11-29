// Integration test: the full-screen streak screen when the day's last daily habit is ticked, and
// the summit screen when a goal's last camp is finished, through the real route tree with fakes.
import { fireEvent, renderRouter, screen, waitFor, within } from 'expo-router/testing-library';

import { AccessibilityInfo } from 'react-native';

import { createSignedInFake } from '@/auth/testing/signedInFake';
import { type FakeHaptics } from '@/celebrations/FakeHaptics';
import { fakeServices } from '@/services/testing/fakeServices';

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

async function givenHabit(title: string, timesPerWeek: number | null = null) {
  await mockServices.habits.add({
    title,
    remindAt: '06:00',
    minutes: null,
    shared: true,
    timesPerWeek,
  });
}

async function givenGoal(steps: string[], title = 'Plan the trip') {
  const [first, ...rest] = steps;
  const goal = await mockServices.goals.create({ title, shared: true, firstStep: first! });
  for (const step of rest) await mockServices.goals.addStep(goal.id, step);
  return (await mockServices.goals.listMine()).find((g) => g.id === goal.id)!;
}

async function openToday() {
  await renderRouter(APP_DIR);
  await screen.findByLabelText('Up next');
}

const tick = async (title: string) =>
  fireEvent.press(await screen.findByRole('checkbox', { name: title }));

const dayDone = () => screen.findByText(/Every habit done today/);

describe('the streak screen', () => {
  test('ticking the last daily habit shows the new streak', async () => {
    await givenHabit('Read');
    await openToday();

    await tick('Read');

    expect(await dayDone()).toBeOnTheScreen();
    expect(await screen.findByLabelText('1 day streak')).toBeOnTheScreen();
  });

  test('the number ticks up with a buzz and confetti', async () => {
    await givenHabit('Read');
    await openToday();

    await tick('Read');
    await screen.findByLabelText('1 day streak');

    // One buzz for the tick, one for the streak.
    expect(haptics.successes).toBe(2);
    expect(screen.getByTestId('confetti')).toBeOnTheScreen();
  });

  test('Continue goes back to Today', async () => {
    await givenHabit('Read');
    await openToday();
    await tick('Read');
    await dayDone();

    await fireEvent.press(screen.getByRole('button', { name: 'Continue' }));

    expect(await screen.findByRole('header', { name: 'Today' })).toBeOnTheScreen();
  });

  test('is not shown while another daily habit is still open', async () => {
    await givenHabit('Read');
    await givenHabit('Stretch');
    await openToday();

    await tick('Read');

    await waitFor(() => expect(screen.getByRole('checkbox', { name: 'Read' })).toBeChecked());
    expect(screen.queryByText(/Every habit done today/)).toBeNull();
  });

  test('a weekly habit left open does not hold it back', async () => {
    await givenHabit('Read');
    await givenHabit('Swim', 2);
    await openToday();

    await tick('Read');

    expect(await dayDone()).toBeOnTheScreen();
  });

  test('Done on the Up next card can finish the day too', async () => {
    await givenHabit('Read');
    await openToday();

    await fireEvent.press(
      within(screen.getByLabelText('Up next')).getByRole('button', { name: 'Done' }),
    );

    expect(await dayDone()).toBeOnTheScreen();
  });

  test('is shown once a day, even if the last habit is unticked and ticked again', async () => {
    await givenHabit('Read');
    await openToday();
    await tick('Read');
    await dayDone();
    await fireEvent.press(screen.getByRole('button', { name: 'Continue' }));
    await tick('Read');
    await waitFor(() => expect(screen.getByRole('checkbox', { name: 'Read' })).not.toBeChecked());

    await tick('Read');

    await waitFor(() => expect(screen.getByRole('checkbox', { name: 'Read' })).toBeChecked());
    expect(screen.queryByText(/Every habit done today/)).toBeNull();
  });
});

describe('the summit screen', () => {
  test('"I did it" on the last camp reaches the summit', async () => {
    const goal = await givenGoal(['Pick dates', 'Book flights']);
    await mockServices.goals.completeStep(goal.steps[0]!.id);
    await renderRouter(APP_DIR, {
      initialUrl: `/camp?goalId=${goal.id}&stepId=${goal.steps[1]!.id}`,
    });

    await fireEvent.press(await screen.findByRole('button', { name: 'I did it' }));

    expect(await screen.findByRole('header', { name: 'Summit reached' })).toBeOnTheScreen();
    expect(screen.getByText('“Plan the trip”')).toBeOnTheScreen();
  });

  test('bursts confetti with a buzz, or only the buzz with reduced motion', async () => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
    const goal = await givenGoal(['Pick dates']);
    await renderRouter(APP_DIR, {
      initialUrl: `/camp?goalId=${goal.id}&stepId=${goal.steps[0]!.id}`,
    });

    await fireEvent.press(await screen.findByRole('button', { name: 'I did it' }));
    await screen.findByRole('header', { name: 'Summit reached' });

    expect(haptics.successes).toBe(1);
    await waitFor(() => expect(screen.queryByTestId('confetti')).toBeNull());
  });

  test('a camp with more to climb goes back to the mountain instead', async () => {
    const goal = await givenGoal(['Pick dates', 'Book flights']);
    await renderRouter(APP_DIR, {
      initialUrl: `/camp?goalId=${goal.id}&stepId=${goal.steps[0]!.id}`,
    });

    await fireEvent.press(await screen.findByRole('button', { name: 'I did it' }));

    expect(await screen.findByRole('header', { name: 'Plan the trip' })).toBeOnTheScreen();
    expect(screen.queryByRole('header', { name: 'Summit reached' })).toBeNull();
  });

  test('ticking the last camp on Today reaches the summit', async () => {
    await givenGoal(['Pick dates']);
    await openToday();

    await tick('Pick dates');

    expect(await screen.findByRole('header', { name: 'Summit reached' })).toBeOnTheScreen();
  });

  test('Continue goes back to Today when the camp was ticked there', async () => {
    await givenGoal(['Pick dates']);
    await openToday();
    await tick('Pick dates');
    await screen.findByRole('header', { name: 'Summit reached' });

    await fireEvent.press(screen.getByRole('button', { name: 'Continue' }));

    expect(await screen.findByRole('header', { name: 'Today' })).toBeOnTheScreen();
  });

  test('Continue goes back to the mountain when the camp sheet was used', async () => {
    const goal = await givenGoal(['Pick dates']);
    await renderRouter(APP_DIR, { initialUrl: `/goals/${goal.id}` });
    await fireEvent.press(await screen.findByRole('button', { name: /^Camp 1: Pick dates$/ }));
    await fireEvent.press(await screen.findByRole('button', { name: 'I did it' }));
    await screen.findByRole('header', { name: 'Summit reached' });

    await fireEvent.press(screen.getByRole('button', { name: 'Continue' }));

    expect(await screen.findByRole('header', { name: 'Plan the trip' })).toBeOnTheScreen();
  });
});
