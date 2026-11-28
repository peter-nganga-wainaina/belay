import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { useServices } from '@/services/ServicesContext';

import { refreshOnChange } from './refreshOnChange';

/** Long enough to gather one action's changes into one refetch, short enough to feel live. */
const REFRESH_DELAY_MS = 300;

/**
 * While signed in, refetches what's on screen when something the user may see changes elsewhere.
 * Everything is refetched rather than working out which query a change touches: with two users,
 * changes are rare and the queries are small.
 */
export function useLiveUpdates(): void {
  const { live } = useServices();
  const queryClient = useQueryClient();
  useEffect(
    () => refreshOnChange(live, () => void queryClient.invalidateQueries(), REFRESH_DELAY_MS),
    [live, queryClient],
  );
}
