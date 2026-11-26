import { type Session as SupabaseSession, type SupabaseClient } from '@supabase/supabase-js';

import {
  AuthError,
  type AuthService,
  type Session,
  type SessionListener,
  type SignUpDetails,
} from './AuthService';
import { toAuthError } from './toAuthError';

/** AuthService backed by Supabase Auth. The thin wrapper keeps Supabase out of the app. */
export class SupabaseAuthService implements AuthService {
  constructor(private readonly client: SupabaseClient) {}

  async signUp({ email, password, name, timeZone }: SignUpDetails): Promise<void> {
    const { error } = await this.client.auth.signUp({
      email,
      password,
      // Read by the profiles trigger in the database.
      options: { data: { name, time_zone: timeZone } },
    });
    if (error) throw toAuthError(error);
  }

  async confirmSignUp(email: string, code: string): Promise<Session> {
    const { data, error } = await this.client.auth.verifyOtp({ email, token: code, type: 'email' });
    if (error) throw toAuthError(error);
    return toSession(data.session);
  }

  async resendConfirmation(email: string): Promise<void> {
    const { error } = await this.client.auth.resend({ type: 'signup', email });
    if (error) throw toAuthError(error);
  }

  async signIn(email: string, password: string): Promise<Session> {
    const { data, error } = await this.client.auth.signInWithPassword({ email, password });
    if (error) throw toAuthError(error);
    return toSession(data.session);
  }

  async requestPasswordReset(email: string): Promise<void> {
    const { error } = await this.client.auth.resetPasswordForEmail(email);
    if (error) throw toAuthError(error);
  }

  async resetPassword(email: string, code: string, newPassword: string): Promise<Session> {
    // Verifying the code signs the user in (as PASSWORD_RECOVERY, which listeners ignore);
    // they only count as signed in once the new password is saved (USER_UPDATED).
    const verified = await this.client.auth.verifyOtp({ email, token: code, type: 'recovery' });
    if (verified.error) throw toAuthError(verified.error);
    const updated = await this.client.auth.updateUser({ password: newPassword });
    if (updated.error) {
      // Don't leave a half-finished reset signed in with the old password.
      await this.client.auth.signOut({ scope: 'local' });
      throw toAuthError(updated.error);
    }
    return toSession(verified.data.session);
  }

  async signOut(): Promise<void> {
    // Supabase's default scope is 'global', which would also sign out the user's other
    // devices. Signing out of Belay on one phone should only affect that phone.
    const { error } = await this.client.auth.signOut({ scope: 'local' });
    if (error) throw toAuthError(error);
  }

  async getSession(): Promise<Session | null> {
    const { data, error } = await this.client.auth.getSession();
    if (error) throw toAuthError(error);
    return data.session ? toSession(data.session) : null;
  }

  onSessionChange(listener: SessionListener): () => void {
    const { data } = this.client.auth.onAuthStateChange((event, session) => {
      // USER_UPDATED completes a password reset; other updates repeat the same session.
      if (event === 'SIGNED_IN' || event === 'USER_UPDATED') listener(toSession(session));
      if (event === 'SIGNED_OUT') listener(null);
    });
    return () => data.subscription.unsubscribe();
  }
}

function toSession(session: SupabaseSession | null): Session {
  // Every call that reaches here should have produced a session; anything else is a bug.
  if (!session?.user.email) {
    throw new AuthError('unknown', 'Supabase returned no session with an email address.');
  }
  return { user: { id: session.user.id, email: session.user.email } };
}
