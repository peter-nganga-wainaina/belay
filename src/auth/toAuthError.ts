import { AuthError, type AuthErrorKind } from './AuthService';

// Supabase Auth error codes (https://supabase.com/docs/guides/auth/debugging/error-codes)
// mapped to the kinds the app distinguishes.
const kindByCode: Record<string, AuthErrorKind> = {
  invalid_credentials: 'invalid_credentials',
  email_not_confirmed: 'email_not_confirmed',
  user_already_exists: 'email_taken',
  email_exists: 'email_taken',
  weak_password: 'weak_password',
  same_password: 'same_password',
  otp_expired: 'invalid_code',
  over_email_send_rate_limit: 'rate_limited',
  over_request_rate_limit: 'rate_limited',
};

type SupabaseLikeError = { name?: string; status?: number; code?: string; message: string };

// Supabase reports both "never reached the server" and 5xx responses as
// AuthRetryableFetchError. Only the first is a network problem; a 5xx is a server fault.
function neverReachedServer(error: SupabaseLikeError): boolean {
  return error.name === 'AuthRetryableFetchError' && !error.status;
}

export function toAuthError(error: SupabaseLikeError): AuthError {
  if (neverReachedServer(error)) {
    return new AuthError('network', error.message, { cause: error });
  }
  const kind = (error.code && kindByCode[error.code]) || 'unknown';
  return new AuthError(kind, error.message, { cause: error });
}
