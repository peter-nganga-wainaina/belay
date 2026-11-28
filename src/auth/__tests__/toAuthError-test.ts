import { AuthError } from '../AuthService';
import { toAuthError } from '../toAuthError';

describe('toAuthError', () => {
  test('a request that never reached the server is a network error', () => {
    const error = toAuthError({
      name: 'AuthRetryableFetchError',
      status: 0,
      message: 'fetch failed',
    });

    expect(error).toBeInstanceOf(AuthError);
    expect(error.kind).toBe('network');
  });

  test('a server error is not mistaken for a network problem', () => {
    const error = toAuthError({
      name: 'AuthRetryableFetchError',
      status: 500,
      message: 'Database error saving new user',
    });

    expect(error.kind).toBe('unknown');
  });

  test.each([
    ['invalid_credentials', 'invalid_credentials'],
    ['email_not_confirmed', 'email_not_confirmed'],
    ['user_already_exists', 'email_taken'],
    ['weak_password', 'weak_password'],
    ['same_password', 'same_password'],
    ['otp_expired', 'invalid_code'],
    ['over_email_send_rate_limit', 'rate_limited'],
  ])('Supabase code %s becomes %s', (code, kind) => {
    expect(toAuthError({ name: 'AuthApiError', status: 400, code, message: 'x' }).kind).toBe(kind);
  });

  test('an unrecognised code is unknown, keeping the original as the cause', () => {
    const original = { name: 'AuthApiError', status: 400, code: 'something_new', message: 'x' };

    const error = toAuthError(original);

    expect(error.kind).toBe('unknown');
    expect(error.cause).toBe(original);
  });
});
