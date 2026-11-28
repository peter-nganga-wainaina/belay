import { AuthError, type AuthErrorKind } from '../AuthService';
import { authErrorMessage } from '../authErrorMessage';

const kinds: AuthErrorKind[] = [
  'invalid_credentials',
  'email_not_confirmed',
  'email_taken',
  'weak_password',
  'same_password',
  'invalid_code',
  'rate_limited',
  'network',
  'unknown',
];

describe('authErrorMessage', () => {
  test.each(kinds)('%s has its own message', (kind) => {
    const message = authErrorMessage(new AuthError(kind, 'raw'));

    expect(message.length).toBeGreaterThan(0);
    expect(message).not.toBe('raw');
  });

  test('every kind gets a different message', () => {
    const messages = kinds.map((kind) => authErrorMessage(new AuthError(kind, 'raw')));

    expect(new Set(messages).size).toBe(kinds.length);
  });

  test('an unexpected error gets the generic message, not its raw text', () => {
    expect(authErrorMessage(new Error('TypeError: x is undefined'))).toBe(
      authErrorMessage(new AuthError('unknown', 'raw')),
    );
  });
});
