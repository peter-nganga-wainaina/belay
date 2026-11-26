import { createContext, type ReactNode, useContext, useEffect, useState } from 'react';

import { type AuthService, type Session } from './AuthService';

export type AuthState =
  { status: 'loading' } | { status: 'signedOut' } | { status: 'signedIn'; session: Session };

type AuthContextValue = { state: AuthState; auth: AuthService };

const AuthContext = createContext<AuthContextValue | null>(null);

const stateFor = (session: Session | null): AuthState =>
  session ? { status: 'signedIn', session } : { status: 'signedOut' };

/** Tracks who is signed in, starting from any session saved on the device. */
export function AuthProvider({ service, children }: { service: AuthService; children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ status: 'loading' });

  useEffect(() => {
    let isActive = true;
    const unsubscribe = service.onSessionChange((session) => setState(stateFor(session)));
    service
      .getSession()
      .then((session) => {
        // A sign-in that finished first is newer than the saved session.
        if (isActive)
          setState((current) => (current.status === 'loading' ? stateFor(session) : current));
      })
      .catch((error: unknown) => {
        // A saved session that can't be read means signing in again, not a stuck splash screen.
        console.warn('Could not restore the saved session.', error);
        if (isActive) setState({ status: 'signedOut' });
      });
    return () => {
      isActive = false;
      unsubscribe();
    };
  }, [service]);

  return <AuthContext.Provider value={{ state, auth: service }}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside an AuthProvider');
  return value;
}
