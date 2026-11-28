import { type ActivityEntry } from './Together';

/** How a feed entry reads: "Sam" + "reached camp “Pick dates”". */
export function activitySentence(
  entry: ActivityEntry,
  partnerName: string,
): { who: string; what: string } {
  const who = entry.by === 'me' ? 'You' : partnerName;
  const other = entry.by === 'me' ? partnerName : 'you';
  const quoted = `“${entry.text ?? ''}”`;
  switch (entry.kind) {
    case 'habit_done':
      return { who, what: `did ${quoted}` };
    case 'all_habits_done':
      return { who, what: 'did every habit for the day' };
    case 'step_done':
      return { who, what: `reached camp ${quoted}` };
    case 'goal_done':
      return { who, what: `reached the summit of ${quoted}` };
    case 'task_done':
      return { who, what: `ticked off ${quoted}` };
    case 'nudge':
      return { who, what: `nudged ${other}` };
    case 'cheer':
      return { who, what: `sent ${other} a cheer` };
  }
}

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** A short, time-zone-free age for a feed entry: "Just now", "5 min ago", "3 days ago". */
export function timeAgo(at: Date, now: Date): string {
  const elapsed = now.getTime() - at.getTime();
  if (elapsed < MINUTE) return 'Just now';
  if (elapsed < HOUR) return `${Math.floor(elapsed / MINUTE)} min ago`;
  if (elapsed < DAY) return `${Math.floor(elapsed / HOUR)} h ago`;
  const days = Math.floor(elapsed / DAY);
  return days === 1 ? '1 day ago' : `${days} days ago`;
}
