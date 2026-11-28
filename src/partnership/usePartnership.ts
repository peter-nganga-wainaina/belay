import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useSignedInUser } from '@/auth/useSignedInUser';
import { partnerGoalsKey } from '@/goals/useGoals';
import { useServices } from '@/services/ServicesContext';
import { activityKey, togetherKey } from '@/together/useTogether';

import { type Partnership, PartnershipError } from './Partnership';

export const partnershipKey = (userId: string) => ['partnership', userId] as const;

export function usePartnership() {
  const { partnership } = useServices();
  const { id } = useSignedInUser();
  return useQuery({ queryKey: partnershipKey(id), queryFn: () => partnership.getMine() });
}

type Change = { kind: 'invite' } | { kind: 'join'; code: string } | { kind: 'leave' };

/** Makes an invite, joins with a code, or leaves; the screen shows the result straight away. */
export function useChangePartnership() {
  const { partnership } = useServices();
  const { id } = useSignedInUser();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (change: Change): Promise<Partnership> => {
      switch (change.kind) {
        case 'invite':
          return partnership.createInvite();
        case 'join':
          return partnership.join(change.code);
        case 'leave':
          await partnership.leave();
          return { status: 'none' };
      }
    },
    onSuccess: (saved) => {
      queryClient.setQueryData(partnershipKey(id), saved);
      // A new or ended partnership changes whose shared things the user can see.
      return Promise.all(
        [partnerGoalsKey(id), togetherKey(id), activityKey(id)].map((queryKey) =>
          queryClient.invalidateQueries({ queryKey }),
        ),
      );
    },
  });
}

/** What to tell the user when a partnership change is refused or fails. */
export function partnershipErrorMessage(error: unknown): string {
  if (error instanceof PartnershipError) {
    switch (error.kind) {
      case 'code_not_found':
        return "That code doesn't work. Check it with your partner: codes work once and last 7 days.";
      case 'own_code':
        return "That's your own code. Send it to your partner for them to enter.";
      case 'already_partnered':
        return 'You already have a partner.';
    }
  }
  return "That didn't work. Check your connection and try again.";
}
