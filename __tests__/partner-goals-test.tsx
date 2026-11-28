// Integration test: the Goals tab's Mine / Partner's switch and the partner's read-only mountain,
// through the real route tree. The partner, Sam, is another user in the same fake stores.
import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import { createSignedInFake } from '@/auth/testing/signedInFake';
import { type GoalsRepository } from '@/goals/Goal';
import { fakeServices } from '@/services/testing/fakeServices';

const APP_DIR = './src/app';

let mockServices: ReturnType<typeof fakeServices>['services'];
jest.mock('@/services/realServices', () => ({ realServices: () => mockServices }));

let fake: ReturnType<typeof fakeServices>;
let samsGoals: GoalsRepository;

beforeEach(async () => {
  fake = fakeServices(await createSignedInFake(), { name: 'Alex', timeZone: 'UTC' });
  mockServices = fake.services;
  samsGoals = fake.goalStore.repositoryFor('sam');
});

async function pairWithSam() {
  const invite = await fake.partnershipStore
    .repositoryFor({ id: 'sam', name: 'Sam' })
    .createInvite();
  if (invite.status !== 'inviting') throw new Error('Expected an invite');
  await mockServices.partnership.join(invite.code);
}

async function openGoals() {
  await renderRouter(APP_DIR, { initialUrl: '/goals' });
  await screen.findByRole('tab', { name: "Partner's" });
}

test('the Goals tab opens on the user’s own goals', async () => {
  await mockServices.goals.create({ title: 'Run a 10k', shared: true, firstStep: 'Buy shoes' });
  await openGoals();

  expect(screen.getByRole('tab', { name: 'Mine' })).toBeSelected();
  expect(await screen.findByRole('button', { name: 'Goal: Run a 10k' })).toBeOnTheScreen();
});

test("without a partner, Partner's says how to pair", async () => {
  await openGoals();

  await fireEvent.press(screen.getByRole('tab', { name: "Partner's" }));

  expect(await screen.findByText(/Pair with your partner in Settings/)).toBeOnTheScreen();
});

test("Partner's shows the partner's shared goals and only a count of private ones", async () => {
  await pairWithSam();
  await samsGoals.create({ title: 'Learn guitar', shared: true, firstStep: 'Buy a guitar' });
  await samsGoals.create({ title: 'Write a will', shared: false, firstStep: 'Find a form' });
  await openGoals();

  await fireEvent.press(screen.getByRole('tab', { name: "Partner's" }));

  expect(await screen.findByRole('button', { name: 'Goal: Learn guitar' })).toBeOnTheScreen();
  expect(screen.queryByText('Write a will')).not.toBeOnTheScreen();
  expect(screen.getByText("1 private goal you can't see")).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'New goal' })).not.toBeOnTheScreen();
});

test("a partner's goal opens their mountain to look at, not to change", async () => {
  await pairWithSam();
  const guitar = await samsGoals.create({
    title: 'Learn guitar',
    shared: true,
    firstStep: 'Buy a guitar',
  });
  await samsGoals.addStep(guitar.id, 'Learn three chords');
  await openGoals();
  await fireEvent.press(screen.getByRole('tab', { name: "Partner's" }));

  await fireEvent.press(await screen.findByRole('button', { name: 'Goal: Learn guitar' }));

  expect(await screen.findByRole('header', { name: 'Learn guitar' })).toBeOnTheScreen();
  expect(screen.getByText(/Sam's climb · 0 of 2 camps/)).toBeOnTheScreen();
  expect(screen.getByText('Buy a guitar')).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: /^Camp 1/ })).not.toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Add a camp' })).not.toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Edit goal' })).not.toBeOnTheScreen();
});
