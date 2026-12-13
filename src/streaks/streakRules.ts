// The streak rules in TypeScript, matching private.refresh_streak() in the streak_freezes
// migration, which is the real authority. The fake uses this copy so screens behave the
// same in tests; the shared contract tests keep the two in step.

import { addDays, type LocalDate, weekStart } from '@/time/localDate';

import { type CoveredBy, type StreakDay, type StreakSummary } from './Streak';

/** A streak freeze bought with XP: held while `usedOn` is null. */
export type HeldFreeze = { id: string; boughtOn: LocalDate; usedOn: LocalDate | null };

/** How a day went for the user's habits: none means no habit was active yet. */
export type DayStatus = 'done' | 'missed' | 'none';

type Input = {
  today: LocalDate;
  /** Rest days a week, Monday to Sunday. */
  allowance: number;
  /** Rest days already used. */
  restDays: readonly LocalDate[];
  /** Freezes bought, oldest first. */
  freezes?: readonly HeldFreeze[];
  dayStatus: (day: LocalDate) => DayStatus;
};

/** The streak, plus the rest days (newest first) and freezes after settling. */
export function settleStreak({
  today,
  allowance,
  restDays,
  freezes: bought = [],
  dayStatus,
}: Input) {
  const used = new Set(restDays);
  const freezes = bought.map((freeze) => ({ ...freeze }));
  const frozen = (day: LocalDate) => freezes.find((freeze) => freeze.usedOn === day);
  let streak = dayStatus(today) === 'done' ? 1 : 0;

  for (let day = addDays(today, -1); ; day = addDays(day, -1)) {
    const status = dayStatus(day);
    if (status === 'none') break;
    if (status === 'done') {
      // A covered day that was logged after all gets its rest day or freeze back.
      used.delete(day);
      const refunded = frozen(day);
      if (refunded) refunded.usedOn = null;
      streak += 1;
    } else if (used.has(day) || frozen(day)) {
      // Already covered.
    } else if (usedInWeek(used, day) < allowance) {
      used.add(day);
    } else {
      // Only once the week's rest days are gone, and only a day on or after the freeze's purchase.
      const spare = freezes.find((freeze) => freeze.usedOn === null && freeze.boughtOn <= day);
      if (!spare) break;
      spare.usedOn = day;
    }
  }

  const coveredBy = (day: LocalDate): CoveredBy | null =>
    used.has(day) ? 'restDay' : frozen(day) ? 'freeze' : null;
  const days: StreakDay[] = [6, 5, 4, 3, 2, 1, 0].map((back) => {
    const day = addDays(today, -back);
    const status = dayStatus(day);
    if (status !== 'missed') return { day, state: status };
    if (day === today) return { day, state: 'open' };
    const by = coveredBy(day);
    return by ? { day, state: 'rest', coveredBy: by } : { day, state: 'missed' };
  });

  const summary: StreakSummary = {
    streak,
    restDaysLeft: Math.max(0, allowance - usedInWeek(used, today)),
    days,
  };
  return { ...summary, restDays: [...used].sort().reverse(), freezes };
}

function usedInWeek(used: ReadonlySet<LocalDate>, day: LocalDate): number {
  const start = weekStart(day);
  return [...used].filter((restDay) => weekStart(restDay) === start).length;
}
