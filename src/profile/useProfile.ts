import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useSignedInUser } from '@/auth/useSignedInUser';
import { useServices } from '@/services/ServicesContext';
import { streakKey } from '@/streaks/useStreak';

import { type ProfileChanges } from './Profile';

const profileKey = (userId: string) => ['profile', userId] as const;

export function useProfile() {
  const { profile } = useServices();
  const { id } = useSignedInUser();
  return useQuery({ queryKey: profileKey(id), queryFn: () => profile.getMine() });
}

/** Saves settings. The time zone and rest days decide the streak, so it is reloaded too. */
export function useUpdateProfile() {
  const { profile } = useServices();
  const { id } = useSignedInUser();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (changes: ProfileChanges) => profile.updateMine(changes),
    onSuccess: (saved) => {
      queryClient.setQueryData(profileKey(id), saved);
      return queryClient.invalidateQueries({ queryKey: streakKey(id) });
    },
  });
}
