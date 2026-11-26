import { type FakeAuthOptions, FakeAuthService } from '../FakeAuthService';

export const TEST_PASSWORD = 'correct-horse-battery';

/** A fake with one confirmed account, signed in, created through the public API. */
export async function createSignedInFake(
  email = 'alex@example.com',
  options?: FakeAuthOptions,
): Promise<FakeAuthService> {
  const auth = new FakeAuthService(options);
  await auth.signUp({ email, password: TEST_PASSWORD, name: 'Alex', timeZone: 'UTC' });
  await auth.confirmSignUp(email, auth.latestCodeSentTo(email));
  return auth;
}

/** A fake with one confirmed account and nobody signed in. */
export async function createSignedOutFake(
  email = 'alex@example.com',
  options?: FakeAuthOptions,
): Promise<FakeAuthService> {
  const auth = await createSignedInFake(email, options);
  await auth.signOut();
  return auth;
}
