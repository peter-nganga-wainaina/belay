// Integration test: pairing with a partner from Settings through the real route tree, with
// fakes for Auth and storage. The partner is another user in the same fake partnership store.
import { fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';

import { createSignedInFake } from '@/auth/testing/signedInFake';
import { type FakePartnershipStore } from '@/partnership/FakePartnershipRepository';
import { type PartnershipRepository } from '@/partnership/Partnership';
import { fakeServices } from '@/services/testing/fakeServices';

const APP_DIR = './src/app';
const CODE = /^[A-Z2-9]{4}-[A-Z2-9]{4}$/;

let mockServices: ReturnType<typeof fakeServices>['services'];
jest.mock('@/services/realServices', () => ({ realServices: () => mockServices }));

let store: FakePartnershipStore;
let sam: PartnershipRepository;

beforeEach(async () => {
  const fake = fakeServices(await createSignedInFake(), { name: 'Alex', timeZone: 'UTC' });
  mockServices = fake.services;
  store = fake.partnershipStore;
  sam = store.repositoryFor({ id: 'sam', name: 'Sam' });
});

async function openSettings() {
  await renderRouter(APP_DIR, { initialUrl: '/settings/partner' });
  await screen.findByRole('button', { name: 'Make an invite code' });
}

async function samsCode(): Promise<string> {
  const invite = await sam.createInvite();
  if (invite.status !== 'inviting') throw new Error('Expected an invite');
  return invite.code;
}

async function enterCode(code: string) {
  await fireEvent.changeText(screen.getByLabelText("Partner's code"), code);
  await fireEvent.press(screen.getByRole('button', { name: 'Join' }));
}

test('without a partner, Settings offers to make a code or enter one', async () => {
  await openSettings();

  expect(screen.getByLabelText("Partner's code")).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Join' })).toBeDisabled();
});

test('making an invite code shows it, ready to send', async () => {
  await openSettings();

  await fireEvent.press(screen.getByRole('button', { name: 'Make an invite code' }));

  const code = await screen.findByLabelText('Your invite code');
  expect(code).toHaveTextContent(CODE);
  expect(screen.getByText(/works once, for 7 days/)).toBeOnTheScreen();
});

test('a new code replaces the one shown', async () => {
  await openSettings();
  await fireEvent.press(screen.getByRole('button', { name: 'Make an invite code' }));
  const first = (await screen.findByLabelText('Your invite code')).props.children;

  await fireEvent.press(screen.getByRole('button', { name: 'Make a new code' }));

  await waitFor(() =>
    expect(screen.getByLabelText('Your invite code').props.children).not.toBe(first),
  );
});

test('cancelling an invite goes back to no partner', async () => {
  await openSettings();
  await fireEvent.press(screen.getByRole('button', { name: 'Make an invite code' }));
  await screen.findByLabelText('Your invite code');

  await fireEvent.press(screen.getByRole('button', { name: 'Cancel invite' }));

  expect(await screen.findByRole('button', { name: 'Make an invite code' })).toBeOnTheScreen();
  expect(await mockServices.partnership.getMine()).toEqual({ status: 'none' });
});

test("entering a partner's code pairs the two users", async () => {
  const code = await samsCode();
  await openSettings();

  await enterCode(code.toLowerCase());

  expect(await screen.findByText(/You and Sam keep each other going/)).toBeOnTheScreen();
  expect(await sam.getMine()).toMatchObject({ status: 'partnered', partner: { name: 'Alex' } });
});

test('a code that does not work says why, and what to do', async () => {
  await openSettings();

  await enterCode('ZZZZ-ZZZZ');

  expect(await screen.findByText(/That code doesn't work/)).toBeOnTheScreen();
  expect(screen.getByText(/work once and last 7 days/)).toBeOnTheScreen();
});

test('entering your own code says to send it instead', async () => {
  await openSettings();
  await fireEvent.press(screen.getByRole('button', { name: 'Make an invite code' }));
  const code = (await screen.findByLabelText('Your invite code')).props.children as string;

  await enterCode(code);

  expect(await screen.findByText(/That's your own code/)).toBeOnTheScreen();
});

test('leaving asks first, then both users are unpaired', async () => {
  const code = await samsCode();
  await openSettings();
  await enterCode(code);
  await screen.findByText(/You and Sam/);

  await fireEvent.press(screen.getByRole('button', { name: 'Leave partnership' }));
  expect(screen.getByText(/stop seeing each other's shared things/)).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Yes, leave' }));

  expect(await screen.findByRole('button', { name: 'Make an invite code' })).toBeOnTheScreen();
  expect(await sam.getMine()).toEqual({ status: 'none' });
});

test('leaving can be called off', async () => {
  const code = await samsCode();
  await openSettings();
  await enterCode(code);
  await screen.findByText(/You and Sam/);

  await fireEvent.press(screen.getByRole('button', { name: 'Leave partnership' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Stay' }));

  expect(screen.getByText(/You and Sam/)).toBeOnTheScreen();
  expect((await sam.getMine()).status).toBe('partnered');
});
