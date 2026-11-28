// Integration test: the forgotten-password flow through the real route tree, with the
// in-memory FakeAuthService standing in for Supabase Auth.
import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import { type FakeAuthService } from '@/auth/FakeAuthService';
import { createSignedOutFake, TEST_PASSWORD } from '@/auth/testing/signedInFake';

const APP_DIR = './src/app';
const NEW_PASSWORD = 'a-brand-new-password';

let mockAuth: FakeAuthService;
jest.mock('@/services/realServices', () => {
  const { fakeServices } = jest.requireActual('@/services/testing/fakeServices');
  return { realServices: () => fakeServices(mockAuth).services };
});

async function fill(label: string, text: string) {
  await fireEvent.changeText(screen.getByLabelText(label), text);
}

async function press(name: string) {
  await fireEvent.press(screen.getByRole('button', { name }));
}

async function requestCodeFromSignIn(email: string) {
  await press('Forgot your password?');
  await fill('Email', email);
  await press('Send code');
  await screen.findByRole('header', { name: 'Choose a new password' });
}

beforeEach(async () => {
  // The fake's cooldown starts at sign-up; a zero cooldown lets a reset follow straight away.
  mockAuth = await createSignedOutFake('alex@example.com', { emailCooldownMs: 0 });
  await renderRouter(APP_DIR);
  await screen.findByRole('header', { name: 'Welcome back' });
});

test('the emailed code and a new password sign the user in', async () => {
  await requestCodeFromSignIn('alex@example.com');

  await fill('Code', mockAuth.latestCodeSentTo('alex@example.com'));
  await fill('New password', NEW_PASSWORD);
  await press('Save new password');

  expect(await screen.findByRole('header', { name: 'Today' })).toBeOnTheScreen();
  await mockAuth.signOut();
  await expect(mockAuth.signIn('alex@example.com', NEW_PASSWORD)).resolves.toBeTruthy();
});

test('a wrong code shows a message and keeps the old password', async () => {
  await requestCodeFromSignIn('alex@example.com');
  const code = mockAuth.latestCodeSentTo('alex@example.com');

  await fill('Code', code === '000000' ? '111111' : '000000');
  await fill('New password', NEW_PASSWORD);
  await press('Save new password');

  expect(await screen.findByRole('alert')).toBeOnTheScreen();
  await expect(mockAuth.signIn('alex@example.com', TEST_PASSWORD)).resolves.toBeTruthy();
});

test('a short new password is caught before the code is used up', async () => {
  await requestCodeFromSignIn('alex@example.com');
  const code = mockAuth.latestCodeSentTo('alex@example.com');

  await fill('Code', code);
  await fill('New password', 'short');
  await press('Save new password');

  expect(screen.getByText(/at least 10 characters/i)).toBeOnTheScreen();
  expect(mockAuth.latestCodeSentTo('alex@example.com')).toBe(code);
});

test('reusing the current password says so, and that a new code is needed', async () => {
  await requestCodeFromSignIn('alex@example.com');

  await fill('Code', mockAuth.latestCodeSentTo('alex@example.com'));
  await fill('New password', TEST_PASSWORD);
  await press('Save new password');

  const alert = await screen.findByRole('alert');
  expect(alert).toHaveTextContent(/current password/i);
  expect(alert).toHaveTextContent(/new code/i);
});

test('an unknown email still moves on to the code screen', async () => {
  await requestCodeFromSignIn('nobody@example.com');

  expect(screen.getByRole('header', { name: 'Choose a new password' })).toBeOnTheScreen();
});
