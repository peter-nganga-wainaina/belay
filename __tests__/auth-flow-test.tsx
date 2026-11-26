// Integration test: the real route tree with the in-memory FakeAuthService, driven the way a
// user would. The fake follows the same contract as Supabase Auth.
import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import { FakeAuthService } from '@/auth/FakeAuthService';
import {
  createSignedInFake,
  createSignedOutFake,
  TEST_PASSWORD,
} from '@/auth/testing/signedInFake';

const APP_DIR = './src/app';

let mockAuth: FakeAuthService;
jest.mock('@/services/realServices', () => {
  const { fakeServices } = jest.requireActual('@/services/testing/fakeServices');
  return { realServices: () => fakeServices(mockAuth).services };
});

async function openApp(fake: FakeAuthService, initialUrl = '/') {
  mockAuth = fake;
  await renderRouter(APP_DIR, { initialUrl });
}

async function fill(label: string, text: string) {
  await fireEvent.changeText(screen.getByLabelText(label), text);
}

async function press(name: string) {
  await fireEvent.press(screen.getByRole('button', { name }));
}

describe('signing in and out', () => {
  test('a signed-out user opening the app sees the sign-in screen', async () => {
    await openApp(new FakeAuthService());

    expect(await screen.findByRole('header', { name: 'Welcome back' })).toBeOnTheScreen();
    expect(screen).toHavePathname('/sign-in');
  });

  test('signing in with the right password opens Today', async () => {
    await openApp(await createSignedOutFake('alex@example.com'));

    await fill('Email', 'alex@example.com');
    await fill('Password', TEST_PASSWORD);
    await press('Sign in');

    expect(await screen.findByRole('header', { name: 'Today' })).toBeOnTheScreen();
  });

  test('a wrong password shows a message and stays on sign-in', async () => {
    await openApp(await createSignedOutFake('alex@example.com'));

    await fill('Email', 'alex@example.com');
    await fill('Password', 'not-the-password');
    await press('Sign in');

    expect(await screen.findByRole('alert')).toBeOnTheScreen();
    expect(screen).toHavePathname('/sign-in');
  });

  test('signing out from Settings returns to sign-in', async () => {
    await openApp(await createSignedInFake());

    await fireEvent.press(await screen.findByRole('tab', { name: 'Settings' }));
    await press('Sign out');

    expect(await screen.findByRole('header', { name: 'Welcome back' })).toBeOnTheScreen();
  });

  test('a signed-in user who opens the sign-in link lands on Today', async () => {
    await openApp(await createSignedInFake(), '/sign-in');

    expect(await screen.findByRole('header', { name: 'Today' })).toBeOnTheScreen();
  });
});

describe('creating an account', () => {
  test('signing up, then entering the emailed code, opens Today', async () => {
    const fake = new FakeAuthService();
    await openApp(fake);

    await press('New here? Create an account');
    await fill('Name', 'Alex');
    await fill('Email', 'alex@example.com');
    await fill('Password', TEST_PASSWORD);
    await press('Create account');

    expect(await screen.findByRole('header', { name: 'Check your email' })).toBeOnTheScreen();
    await fill('Code', fake.latestCodeSentTo('alex@example.com'));
    await press('Confirm');

    expect(await screen.findByRole('header', { name: 'Today' })).toBeOnTheScreen();
  });

  test('form problems are shown and no account is created', async () => {
    const fake = new FakeAuthService();
    await openApp(fake, '/sign-up');

    await fill('Email', 'alex@example.com');
    await fill('Password', 'short');
    await press('Create account');

    expect(screen.getByText(/at least 10 characters/i)).toBeOnTheScreen();
    expect(() => fake.latestCodeSentTo('alex@example.com')).toThrow();
  });

  test('signing in before confirming goes to the code screen', async () => {
    const fake = new FakeAuthService();
    await fake.signUp({
      email: 'alex@example.com',
      password: TEST_PASSWORD,
      name: 'Alex',
      timeZone: 'UTC',
    });
    await openApp(fake);

    await fill('Email', 'alex@example.com');
    await fill('Password', TEST_PASSWORD);
    await press('Sign in');

    expect(await screen.findByRole('header', { name: 'Check your email' })).toBeOnTheScreen();
  });

  test('a wrong code shows a message and keeps the user on the code screen', async () => {
    const fake = new FakeAuthService();
    await fake.signUp({
      email: 'alex@example.com',
      password: TEST_PASSWORD,
      name: 'Alex',
      timeZone: 'UTC',
    });
    const wrongCode = fake.latestCodeSentTo('alex@example.com') === '000000' ? '111111' : '000000';
    await openApp(fake, '/confirm?email=alex%40example.com');

    await fill('Code', wrongCode);
    await press('Confirm');

    expect(await screen.findByRole('alert')).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Check your email' })).toBeOnTheScreen();
  });
});
