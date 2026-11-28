import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useSignedInUser } from '@/auth/useSignedInUser';
import { useServices } from '@/services/ServicesContext';

import { type ActivityEntry, type PartnerAction } from './Together';

export const togetherKey = (userId: string) => ['together', userId] as const;
export const activityKey = (userId: string) => ['activity', userId] as const;

export function useTogetherSummary() {
  const { together } = useServices();
  const { id } = useSignedInUser();
  return useQuery({ queryKey: togetherKey(id), queryFn: () => together.getSummary() });
}

export function useActivity() {
  const { together } = useServices();
  const { id } = useSignedInUser();
  return useQuery({ queryKey: activityKey(id), queryFn: () => together.listActivity() });
}

/** Hearts or un-hearts the partner's entry, showing it straight away and undoing it on failure. */
export function useSetHeart() {
  const { together } = useServices();
  const { id } = useSignedInUser();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ entryId, hearted }: { entryId: string; hearted: boolean }) =>
      together.setHeart(entryId, hearted),
    onMutate: async ({ entryId, hearted }) => {
      await queryClient.cancelQueries({ queryKey: activityKey(id) });
      const previous = queryClient.getQueryData<ActivityEntry[]>(activityKey(id));
      queryClient.setQueryData<ActivityEntry[]>(activityKey(id), (entries) =>
        entries?.map((entry) => (entry.id === entryId ? { ...entry, hearted } : entry)),
      );
      return { previous };
    },
    onError: (_error, _change, context) => {
      queryClient.setQueryData(activityKey(id), context?.previous);
    },
  });
}

/** Sends the partner a nudge or a cheer; the user's feed then shows it. */
export function useSendToPartner() {
  const { together } = useServices();
  const { id } = useSignedInUser();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (action: PartnerAction) => together.send(action),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: activityKey(id) }),
  });
}
