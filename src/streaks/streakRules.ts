// The streak rules in TypeScript, matching refresh_my_streak() in the create_streaks
// migration, which is the real authority. The fake uses this copy so screens behave the
// same in tests; the shared contract tests keep the two in step.

import { addDays, type LocalDate, parseLocalDate } from '@/time/localDate';

import { type StreakDay, type StreakSummary } from './Streak';

/** How a day went for the user's habits: none means no habit was active yet. */
export type DayStatus = 'done' | 'missed' | 'none';

type Input = {
  today: LocalDate;
  /** Rest days a week, Monday to Sunday. */
  allowance: number;
  /** Rest days already used. */
  restDays: readonly LocalDate[];
  dayStatus: (day: LocalDate) => DayStatus;
};

/** The streak, plus the rest days after settling (newest first). */
export function settleStreak({ today, allowance, restDays, dayStatus }: Input) {
  const used = new Set(restDays);
  let streak = dayStatus(today) === 'done' ? 1 : 0;

  for (let day = addDays(today, -1); ; day = addDays(day, -1)) {
    const status = dayStatus(day);
    if (status === 'none') break;
    if (status === 'done') {
      used.delete(day);
      streak += 1;
    } else if (!used.has(day)) {
      if (usedInWeek(used, day) >= allowance) break;
      used.add(day);
    }
  }

  const days: StreakDay[] = [6, 5, 4, 3, 2, 1, 0].map((back) => {
    const day = addDays(today, -back);
    const status = dayStatus(day);
    if (status !== 'missed') return { day, state: status };
    if (day === today) return { day, state: 'open' };
    return { day, state: used.has(day) ? 'rest' : 'missed' };
  });

  const summary: StreakSummary = {
    streak,
    restDaysLeft: Math.max(0, allowance - usedInWeek(used, today)),
    days,
  };
  return { ...summary, restDays: [...used].sort().reverse() };
}

/** The Monday starting the week that holds `day`. */
function weekStart(day: LocalDate): LocalDate {
  const weekday = new Date(parseLocalDate(day)).getUTCDay(); // 0 is Sunday
  return addDays(day, -((weekday + 6) % 7));
}

function usedInWeek(used: ReadonlySet<LocalDate>, day: LocalDate): number {
  const start = weekStart(day);
  return [...used].filter((restDay) => weekStart(restDay) === start).length;
}
