import { type AuthUser } from './AuthService';
import { useAuth } from './AuthProvider';

/** The signed-in user. Only for screens behind the sign-in gate, where there always is one. */
export function useSignedInUser(): AuthUser {
  const { state } = useAuth();
  if (state.status !== 'signedIn') throw new Error('useSignedInUser needs a signed-in user');
  return state.session.user;
}
