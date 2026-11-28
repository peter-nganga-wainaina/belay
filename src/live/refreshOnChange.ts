import { type LiveUpdates } from './LiveUpdates';

/**
 * Calls `refresh` once a burst of changes has paused for `delayMs`. One user action can touch
 * several tables (reaching a camp writes the camp and an activity entry), so this keeps it to one
 * refetch. Returns a function that stops listening and drops a refresh still waiting.
 */
export function refreshOnChange(
  live: LiveUpdates,
  refresh: () => void,
  delayMs: number,
): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const unsubscribe = live.subscribe(() => {
    clearTimeout(timer);
    timer = setTimeout(refresh, delayMs);
  });
  return () => {
    clearTimeout(timer);
    unsubscribe();
  };
}
