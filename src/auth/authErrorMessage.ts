import { AuthError, type AuthErrorKind } from './AuthService';

const messages: Record<AuthErrorKind, string> = {
  invalid_credentials: "That email and password don't match. Check them and try again.",
  email_not_confirmed: 'Confirm your email first. We sent you a 6-digit code.',
  email_taken: 'There is already an account with this email. Try signing in instead.',
  weak_password: 'Choose a password of at least 10 characters.',
  same_password:
    'That is your current password. Choose a different one, and send yourself a new code: the last one is used up.',
  invalid_code: "That code didn't work. Check the latest email, or ask for a new code.",
  rate_limited: 'Give it a minute before asking for another email.',
  network: "Can't reach Belay right now. Check your connection and try again.",
  unknown: 'Something went wrong on our side. Please try again.',
};

/** Friendly copy for an error from the AuthService. Raw error text is never shown. */
export function authErrorMessage(error: unknown): string {
  return messages[error instanceof AuthError ? error.kind : 'unknown'];
}
