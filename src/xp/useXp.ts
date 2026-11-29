import { useQuery } from '@tanstack/react-query';

import { useSignedInUser } from '@/auth/useSignedInUser';
import { useServices } from '@/services/ServicesContext';

export function useXp() {
  const { xp } = useServices();
  const { id } = useSignedInUser();
  return useQuery({
    queryKey: ['xp', id],
    queryFn: () => xp.getMine(),
    // Fetched afresh each time it's shown: nearly every change moves it, and only the streak
    // sheet shows it, so this beats invalidating it from every habit, to-do and goal change.
    staleTime: 0,
  });
}
