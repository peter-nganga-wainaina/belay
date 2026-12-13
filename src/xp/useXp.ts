import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useSignedInUser } from '@/auth/useSignedInUser';
import { useServices } from '@/services/ServicesContext';

/** Every XP query starts with this, so ticking things off can refresh them all at once. */
export const xpKey = (userId: string) => ['xp', userId] as const;
const walletKey = (userId: string) => [...xpKey(userId), 'wallet'] as const;

/** The XP balance and freezes held. Ticks, to-dos and camps refresh it as they're done. */
export function useXpWallet() {
  const { xp } = useServices();
  const { id } = useSignedInUser();
  return useQuery({ queryKey: walletKey(id), queryFn: () => xp.getWallet(), staleTime: 0 });
}

export function useBuyFreeze() {
  const { xp } = useServices();
  const { id } = useSignedInUser();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => xp.buyFreeze(),
    onSuccess: ({ wallet }) => queryClient.setQueryData(walletKey(id), wallet),
  });
}
