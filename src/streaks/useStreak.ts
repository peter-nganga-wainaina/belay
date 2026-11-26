import { useQuery } from '@tanstack/react-query';

import { useSignedInUser } from '@/auth/useSignedInUser';
import { useServices } from '@/services/ServicesContext';

/** Habit changes invalidate this key, since they are what moves the streak. */
export const streakKey = (userId: string) => ['streak', userId] as const;

export function useStreak() {
  const { streaks } = useServices();
  const { id } = useSignedInUser();
  return useQuery({ queryKey: streakKey(id), queryFn: () => streaks.refresh() });
}
