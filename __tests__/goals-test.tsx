// Integration test: creating goals, adding steps and climbing them through the real route
// tree, with fakes for Auth, the profile and storage.
import { fireEvent, renderRouter, screen, waitFor, within } from 'expo-router/testing-library';

import { createSignedInFake } from '@/auth/testing/signedInFake';
import { fakeServices } from '@/services/testing/fakeServices';

const APP_DIR = './src/app';

let mockServices: ReturnType<typeof fakeServices>['services'];
jest.mock('@/services/realServices', () => ({ realServices: () => mockServices }));

beforeEach(async () => {
  mockServices = fakeServices(await createSignedInFake()).services;
});

async function openToday() {
  await renderRouter(APP_DIR);
  await screen.findByRole('header', { name: 'Today' });
}

async function openAddSheet(kind: 'Goal' | 'Goal step') {
  await fireEvent.press(screen.getByRole('button', { name: 'Add something' }));
  await fireEvent.press(await screen.findByRole('tab', { name: kind }));
}

async function createGoal(title: string, firstStep: string, options: { private?: boolean } = {}) {
  await openAddSheet('Goal');
  await fireEvent.changeText(screen.getByLabelText('What is it?'), title);
  await fireEvent.changeText(screen.getByLabelText('First small step'), firstStep);
  if (options.private) await fireEvent(screen.getByLabelText(/^Share with/), 'valueChange', false);
  await fireEvent.press(screen.getByRole('button', { name: 'Add goal' }));
  // A new goal opens on its mountain.
  await screen.findByRole('header', { name: title });
}

async function addStep(title: string, options: { goal?: string; place?: RegExp } = {}) {
  await openAddSheet('Goal step');
  await fireEvent.changeText(screen.getByLabelText('What is it?'), title);
  if (options.goal) await fireEvent.press(screen.getByRole('radio', { name: options.goal }));
  if (options.place) await fireEvent.press(screen.getByRole('radio', { name: options.place }));
  await fireEvent.press(screen.getByRole('button', { name: 'Add step' }));
  await waitFor(() => expect(screen.queryByRole('button', { name: 'Add step' })).toBeNull());
}

async function goToTab(name: 'Today' | 'Goals') {
  await fireEvent.press(screen.getByRole('tab', { name }));
  // The Goals tab remembers an open goal; a second tap goes back to the list.
  if (name === 'Goals' && screen.queryByRole('button', { name: 'Back to goals' })) {
    await fireEvent.press(screen.getByRole('tab', { name }));
  }
  await screen.findByRole('header', { name });
}

/** Waits for the card to show `text`, since the list refetches after each change. */
const expectCard = async (title: string, text: string | RegExp) =>
  expect(
    await within(await screen.findByLabelText(`Goal: ${title}`)).findByText(text),
  ).toBeOnTheScreen();

describe('the Goals tab', () => {
  test('with no goals, it invites the user to make one', async () => {
    await openToday();
    await goToTab('Goals');

    expect(screen.getByText(/No goals yet/)).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'New goal' }));

    expect(await screen.findByRole('tab', { name: 'Goal', selected: true })).toBeOnTheScreen();
  });

  test('a new goal shows its first step as next, with nothing done', async () => {
    await openToday();
    await createGoal('Run a 10k', 'Buy running shoes');
    await goToTab('Goals');

    await expectCard('Run a 10k', /Buy running shoes/);
    await expectCard('Run a 10k', /0 of 1/);
    await expectCard('Run a 10k', 'Shared');
  });

  test('a goal kept private says so', async () => {
    await openToday();
    await createGoal('Run a 10k', 'Buy running shoes', { private: true });
    await goToTab('Goals');

    await expectCard('Run a 10k', 'Private');
  });
});

describe('adding a goal step', () => {
  test('with no goals, the sheet asks for a goal first', async () => {
    await openToday();
    await openAddSheet('Goal step');

    expect(screen.getByText('Make a goal first.')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Add step' })).toBeNull();
  });

  test('a step goes last by default', async () => {
    await openToday();
    await createGoal('Run a 10k', 'Buy running shoes');

    await addStep('Run 5k');

    await goToTab('Goals');
    await expectCard('Run a 10k', /Buy running shoes/);
    await expectCard('Run a 10k', /0 of 2/);
  });

  test('a step placed as the next camp becomes the next step', async () => {
    await openToday();
    await createGoal('Run a 10k', 'Buy running shoes');

    await addStep('Find a route', { place: /^Next camp/ });

    await goToTab('Goals');
    await expectCard('Run a 10k', /Find a route/);
  });

  test('the step goes to the goal chosen', async () => {
    await openToday();
    await createGoal('Run a 10k', 'Buy running shoes');
    await createGoal('Plan a trip', 'Pick dates');

    await addStep('Book flights', { goal: 'Plan a trip' });

    await goToTab('Goals');
    await expectCard('Plan a trip', /0 of 2/);
    await expectCard('Run a 10k', /0 of 1/);
  });
});

describe('next goal steps on Today', () => {
  test('each goal offers its next step, labelled with the goal', async () => {
    await openToday();
    await createGoal('Run a 10k', 'Buy running shoes');
    await goToTab('Today');

    expect(await screen.findByRole('header', { name: 'Next goal steps' })).toBeOnTheScreen();
    const row = screen.getByRole('checkbox', { name: 'Buy running shoes' }).parent!.parent!;
    expect(within(row).getByText('Run a 10k')).toBeOnTheScreen();
  });

  test('checking a step off moves the goal on to its next step', async () => {
    await openToday();
    await createGoal('Run a 10k', 'Buy running shoes');
    await addStep('Run 5k');
    await goToTab('Today');

    await fireEvent.press(await screen.findByRole('checkbox', { name: 'Buy running shoes' }));

    expect(await screen.findByRole('checkbox', { name: 'Run 5k' })).toBeOnTheScreen();
    expect(screen.queryByRole('checkbox', { name: 'Buy running shoes' })).toBeNull();
  });

  test('a goal with every step done leaves Today and is finished on its card', async () => {
    await openToday();
    await createGoal('Run a 10k', 'Buy running shoes');
    await goToTab('Today');

    await fireEvent.press(await screen.findByRole('checkbox', { name: 'Buy running shoes' }));
    // The last camp opens the summit screen; Continue comes back to Today.
    await fireEvent.press(await screen.findByRole('button', { name: 'Continue' }));
    await screen.findByText(/Nothing on your list yet/);

    await goToTab('Goals');
    await expectCard('Run a 10k', /Finished/);
    await expectCard('Run a 10k', /1 of 1/);
  });
});
