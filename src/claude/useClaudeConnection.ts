import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useSignedInUser } from '@/auth/useSignedInUser';
import { useServices } from '@/services/ServicesContext';

import { type ClaudeAccess } from './ClaudeConnection';

const claudeConnectionKey = (userId: string) => ['claudeConnection', userId] as const;

/** Whether Claude is connected. Read each time it's shown, as connecting happens outside the app. */
export function useClaudeConnection() {
  const { claudeConnection } = useServices();
  const { id } = useSignedInUser();
  return useQuery({
    queryKey: claudeConnectionKey(id),
    queryFn: () => claudeConnection.getMine(),
    staleTime: 0,
  });
}

export type ClaudeChange = { kind: 'access'; access: ClaudeAccess } | { kind: 'disconnect' };

export function useChangeClaudeConnection() {
  const { claudeConnection } = useServices();
  const { id } = useSignedInUser();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (change: ClaudeChange) =>
      change.kind === 'access'
        ? claudeConnection.setAccess(change.access)
        : claudeConnection.disconnect(),
    // After a failure too: disconnecting can fail with part of it done.
    onSettled: () => queryClient.invalidateQueries({ queryKey: claudeConnectionKey(id) }),
  });
}
