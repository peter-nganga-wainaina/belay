// One description of how authentication behaves, run against every AuthService: the fake
// (in the unit tests) and real Supabase Auth (in the integration tests). If the fake drifts
// from the real thing, the integration run fails.

import { AuthError, type AuthErrorKind, type AuthService, type Session } from '../AuthService';

export type AuthContractHarness = {
  /** A fresh service with no signed-in user. */
  createService: () => AuthService;
  /** The most recent confirmation code emailed to this address. */
  readLatestCode: (email: string) => Promise<string>;
  /** Waits until another email to the same address is allowed. */
  waitForEmailCooldown: () => Promise<void>;
};

const PASSWORD = 'correct-horse-battery';

function uniqueEmail(): string {
  return `contract-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@test.belay`;
}

async function expectAuthError(attempt: Promise<unknown>, kind: AuthErrorKind) {
  await expect(attempt).rejects.toBeInstanceOf(AuthError);
  await expect(attempt).rejects.toMatchObject({ kind });
}

export function describeAuthContract(name: string, harness: AuthContractHarness) {
  describe(`${name} follows the auth contract`, () => {
    let auth: AuthService;
    let email: string;

    beforeEach(() => {
      auth = harness.createService();
      email = uniqueEmail();
    });

    async function signUpAndConfirm(): Promise<Session> {
      await auth.signUp({ email, password: PASSWORD, name: 'Alex', timeZone: 'Pacific/Auckland' });
      return auth.confirmSignUp(email, await harness.readLatestCode(email));
    }

    test('confirming sign-up with the emailed code signs the user in', async () => {
      const session = await signUpAndConfirm();

      expect(session.user.email).toBe(email);
      expect(await auth.getSession()).toMatchObject({ user: { email } });
    });

    test('signing in before confirming is refused', async () => {
      await auth.signUp({ email, password: PASSWORD, name: 'Alex', timeZone: 'UTC' });

      await expectAuthError(auth.signIn(email, PASSWORD), 'email_not_confirmed');
    });

    test('a wrong confirmation code is refused', async () => {
      await auth.signUp({ email, password: PASSWORD, name: 'Alex', timeZone: 'UTC' });
      const realCode = await harness.readLatestCode(email);
      const wrongCode = realCode === '000000' ? '111111' : '000000';

      await expectAuthError(auth.confirmSignUp(email, wrongCode), 'invalid_code');
    });

    test('asking for another code straight away is refused', async () => {
      await auth.signUp({ email, password: PASSWORD, name: 'Alex', timeZone: 'UTC' });

      await expectAuthError(auth.resendConfirmation(email), 'rate_limited');
    });

    test('a resent code confirms the account', async () => {
      await auth.signUp({ email, password: PASSWORD, name: 'Alex', timeZone: 'UTC' });
      await harness.waitForEmailCooldown();
      await auth.resendConfirmation(email);

      const session = await auth.confirmSignUp(email, await harness.readLatestCode(email));

      expect(session.user.email).toBe(email);
    });

    test('a password shorter than 10 characters is refused', async () => {
      await expectAuthError(
        auth.signUp({ email, password: 'short-pw1', name: 'Alex', timeZone: 'UTC' }),
        'weak_password',
      );
    });

    test('a confirmed user can sign in with their password', async () => {
      await signUpAndConfirm();
      await auth.signOut();

      const session = await auth.signIn(email, PASSWORD);

      expect(session.user.email).toBe(email);
    });

    test('a wrong password is refused', async () => {
      await signUpAndConfirm();
      await auth.signOut();

      await expectAuthError(auth.signIn(email, 'not-the-password'), 'invalid_credentials');
    });

    test('an unknown email gets the same refusal as a wrong password', async () => {
      await expectAuthError(auth.signIn(uniqueEmail(), PASSWORD), 'invalid_credentials');
    });

    test('signing up again with a confirmed email is refused and changes nothing', async () => {
      await signUpAndConfirm();
      await auth.signOut();

      await expectAuthError(
        auth.signUp({ email, password: 'a-different-password', name: 'Eve', timeZone: 'UTC' }),
        'email_taken',
      );
      await expect(auth.signIn(email, PASSWORD)).resolves.toMatchObject({ user: { email } });
    });

    describe('forgotten password', () => {
      const NEW_PASSWORD = 'a-brand-new-password';

      async function requestResetCode(): Promise<string> {
        await signUpAndConfirm();
        await auth.signOut();
        await harness.waitForEmailCooldown();
        await auth.requestPasswordReset(email);
        return harness.readLatestCode(email);
      }

      test('the emailed code sets a new password and signs the user in', async () => {
        const code = await requestResetCode();

        const session = await auth.resetPassword(email, code, NEW_PASSWORD);
        await auth.signOut();

        expect(session.user.email).toBe(email);
        await expect(auth.signIn(email, NEW_PASSWORD)).resolves.toMatchObject({ user: { email } });
        await expectAuthError(auth.signIn(email, PASSWORD), 'invalid_credentials');
      });

      test('a wrong code is refused and the old password still works', async () => {
        const code = await requestResetCode();
        const wrongCode = code === '000000' ? '111111' : '000000';

        await expectAuthError(auth.resetPassword(email, wrongCode, NEW_PASSWORD), 'invalid_code');
        await expect(auth.signIn(email, PASSWORD)).resolves.toMatchObject({ user: { email } });
      });

      test('a weak new password is refused, leaving the user signed out', async () => {
        const code = await requestResetCode();

        await expectAuthError(auth.resetPassword(email, code, 'short-pw1'), 'weak_password');
        expect(await auth.getSession()).toBeNull();
        await expect(auth.signIn(email, PASSWORD)).resolves.toMatchObject({ user: { email } });
      });

      test('reusing the current password is refused, leaving the user signed out', async () => {
        const code = await requestResetCode();

        await expectAuthError(auth.resetPassword(email, code, PASSWORD), 'same_password');
        expect(await auth.getSession()).toBeNull();
        await expect(auth.signIn(email, PASSWORD)).resolves.toMatchObject({ user: { email } });
      });

      test('a code is used up by a refused password, so a retry needs a new code', async () => {
        const code = await requestResetCode();
        await expectAuthError(auth.resetPassword(email, code, 'short-pw1'), 'weak_password');

        await expectAuthError(auth.resetPassword(email, code, NEW_PASSWORD), 'invalid_code');
      });

      test('asking for a code for an unknown email looks the same as a known one', async () => {
        await expect(auth.requestPasswordReset(uniqueEmail())).resolves.toBeUndefined();
      });
    });

    test('signing out ends the session', async () => {
      await signUpAndConfirm();

      await auth.signOut();

      expect(await auth.getSession()).toBeNull();
    });

    test('session listeners hear about sign-in and sign-out', async () => {
      const heard: (string | null)[] = [];
      const unsubscribe = auth.onSessionChange((session) =>
        heard.push(session?.user.email ?? null),
      );

      await signUpAndConfirm();
      await auth.signOut();
      unsubscribe();
      await auth.signIn(email, PASSWORD);

      expect(heard).toEqual([email, null]);
    });
  });
}
