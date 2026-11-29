// Integration test: what each screen says when there's nothing on it yet, through the real route
// tree with fakes. The partner, Sam, is another user in the same fake stores.
import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import { createSignedInFake } from '@/auth/testing/signedInFake';
import { fakeServices } from '@/services/testing/fakeServices';

const APP_DIR = './src/app';

let mockServices: ReturnType<typeof fakeServices>['services'];
jest.mock('@/services/realServices', () => ({ realServices: () => mockServices }));

let fake: ReturnType<typeof fakeServices>;

beforeEach(async () => {
  fake = fakeServices(await createSignedInFake(), { name: 'Alex', timeZone: 'UTC' });
  mockServices = fake.services;
});

async function pairWithSam() {
  const invite = await fake.partnershipStore
    .repositoryFor({ id: 'sam', name: 'Sam' })
    .createInvite();
  if (invite.status !== 'inviting') throw new Error('Expected an invite');
  await mockServices.partnership.join(invite.code);
}

async function openPartnersGoals() {
  await renderRouter(APP_DIR, { initialUrl: '/goals' });
  await fireEvent.press(await screen.findByRole('tab', { name: "Partner's" }));
}

describe('Today', () => {
  test('a new user is invited to add a first to-do', async () => {
    await renderRouter(APP_DIR);

    expect(await screen.findByRole('header', { name: 'Your day is open' })).toBeOnTheScreen();
    expect(screen.getByText(/Nothing on your list yet/)).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Add your first to-do' })).toBeOnTheScreen();
  });
});

describe('Goals', () => {
  test('with no goals, it asks what to work towards', async () => {
    await renderRouter(APP_DIR, { initialUrl: '/goals' });

    expect(await screen.findByRole('header', { name: 'No goals yet' })).toBeOnTheScreen();
    expect(screen.getByText(/What would you like to work towards/)).toBeOnTheScreen();
  });

  test("without a partner, Partner's offers a way to Settings", async () => {
    await openPartnersGoals();

    expect(await screen.findByRole('header', { name: 'No partner yet' })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Go to Settings' }));

    expect(await screen.findByRole('header', { name: 'Settings' })).toBeOnTheScreen();
  });

  test("a partner who hasn't shared a goal yet is named", async () => {
    await pairWithSam();
    await openPartnersGoals();

    expect(await screen.findByRole('header', { name: 'Nothing shared yet' })).toBeOnTheScreen();
    expect(screen.getByText("Sam hasn't shared any goals yet.")).toBeOnTheScreen();
  });
});

describe('Together', () => {
  test('without a partner, it says what pairing brings', async () => {
    await renderRouter(APP_DIR, { initialUrl: '/together' });

    expect(await screen.findByRole('header', { name: 'Better together' })).toBeOnTheScreen();
    expect(screen.getByText(/Pair with your partner in Settings/)).toBeOnTheScreen();
  });

  test('paired, with nothing shared or done yet, it says what will show up', async () => {
    await pairWithSam();
    await renderRouter(APP_DIR, { initialUrl: '/together' });

    expect(await screen.findByText('Goals either of you shares show up here.')).toBeOnTheScreen();
    expect(
      await screen.findByText('When either of you finishes something shared, it shows up here.'),
    ).toBeOnTheScreen();
  });
});
