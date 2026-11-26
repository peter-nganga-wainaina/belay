import { focusManager, QueryClient } from '@tanstack/react-query';
import { AppState, Platform } from 'react-native';

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // TanStack's default is 3 retries; two is plenty on a phone and fails faster offline.
        retry: 2,
        // Data counts as fresh for 30 s (the default is 0), so switching tabs doesn't refetch
        // on every visit. Coming back to the app still refetches.
        staleTime: 30_000,
      },
    },
  });
}

/**
 * React Native has no window focus, so TanStack can't tell when the app comes back. Telling
 * it about AppState makes queries refetch when the user returns, e.g. the next morning.
 */
export function refetchWhenAppReturns(): () => void {
  if (Platform.OS === 'web') return () => {};
  const subscription = AppState.addEventListener('change', (state) =>
    focusManager.setFocused(state === 'active'),
  );
  return () => subscription.remove();
}
