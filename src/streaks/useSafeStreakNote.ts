import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useServices } from '@/services/ServicesContext';
import { type LocalDate } from '@/time/localDate';

import { type StreakSummary } from './Streak';
import { type SafeStreakNote, safeStreakNote } from './streakViews';

const KEY = ['streak-safe-acknowledged'] as const;

/** Today's "streak is safe" note, if there's one the user hasn't seen, and a way to dismiss it. */
export function useSafeStreakNote(summary: StreakSummary | undefined): {
  note: SafeStreakNote | null;
  acknowledge: () => void;
} {
  const { streakNotices } = useServices();
  const queryClient = useQueryClient();
  const acknowledged = useQuery({ queryKey: KEY, queryFn: () => streakNotices.lastAcknowledged() });
  const acknowledge = useMutation({
    mutationFn: (day: LocalDate) => streakNotices.acknowledge(day),
    // Hidden at once; if saving fails it may come back next time, which does no harm.
    onMutate: (day) => queryClient.setQueryData(KEY, day),
  });
  const note =
    summary && acknowledged.isSuccess ? safeStreakNote(summary, acknowledged.data) : null;
  return { note, acknowledge: () => note && acknowledge.mutate(note.day) };
}
