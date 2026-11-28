// The app's view of authentication. Screens and logic depend on this interface, never on
// Supabase directly, so tests can use FakeAuthService and the provider stays swappable.

export type AuthUser = { id: string; email: string };
export type Session = { user: AuthUser };

export type SignUpDetails = {
  email: string;
  password: string;
  name: string;
  /** IANA zone, e.g. 'Pacific/Auckland'. Days and streaks are computed in it. */
  timeZone: string;
};

export type AuthErrorKind =
  | 'invalid_credentials'
  | 'email_not_confirmed'
  | 'email_taken'
  | 'weak_password'
  | 'same_password'
  | 'invalid_code'
  | 'rate_limited'
  | 'network'
  | 'unknown';

export class AuthError extends Error {
  constructor(
    readonly kind: AuthErrorKind,
    message: string,
    options?: { cause?: unknown },
  ) {
    super(message, options);
    this.name = 'AuthError';
  }
}

export type SessionListener = (session: Session | null) => void;

export interface AuthService {
  /**
   * Creates an unconfirmed account and emails a 6-digit confirmation code. Fails with
   * 'email_taken' if the email already has a confirmed account. Signing up again before
   * confirming just sends a new code.
   */
  signUp(details: SignUpDetails): Promise<void>;
  /** Confirms the account with the emailed code and signs the user in. */
  confirmSignUp(email: string, code: string): Promise<Session>;
  /**
   * Emails a fresh confirmation code. Fails with 'rate_limited' if asked again before the
   * cooldown since the last email has passed.
   */
  resendConfirmation(email: string): Promise<void>;
  signIn(email: string, password: string): Promise<Session>;
  /**
   * Emails a 6-digit code for choosing a new password. Succeeds the same way for an unknown
   * email, so nobody can use it to find out who has an account.
   */
  requestPasswordReset(email: string): Promise<void>;
  /**
   * Sets a new password using the emailed code, and signs the user in. If the new password is
   * refused, the user stays signed out and keeps their old password. Fails with 'same_password'
   * if the new password is the current one.
   */
  resetPassword(email: string, code: string, newPassword: string): Promise<Session>;
  signOut(): Promise<void>;
  getSession(): Promise<Session | null>;
  /** Calls the listener after every sign-in and sign-out. Returns an unsubscribe function. */
  onSessionChange(listener: SessionListener): () => void;
}
