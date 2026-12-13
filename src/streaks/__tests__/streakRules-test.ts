import { addDays, type LocalDate } from '@/time/localDate';

import { type DayStatus, settleStreak } from '../streakRules';

// A Thursday, so the week (Monday to Sunday) started three days earlier.
const TODAY = '2026-03-05';
const MONDAY = '2026-03-02';

/** Days are done unless listed as missed; nothing before `firstDay` had habits. */
function history(options: { missed?: LocalDate[]; firstDay?: LocalDate; todayDone?: boolean }) {
  const { missed = [], firstDay = addDays(TODAY, -30), todayDone = false } = options;
  return (day: LocalDate): DayStatus => {
    if (day < firstDay) return 'none';
    if (day === TODAY) return todayDone ? 'done' : 'missed';
    return missed.includes(day) ? 'missed' : 'done';
  };
}

const settle = (
  dayStatus: (day: LocalDate) => DayStatus,
  restDays: LocalDate[] = [],
  allowance = 1,
) => settleStreak({ today: TODAY, allowance, restDays, dayStatus });

test('each day with every habit done counts, today once it is done', () => {
  expect(settle(history({ firstDay: addDays(TODAY, -3) })).streak).toBe(3);
  expect(settle(history({ firstDay: addDays(TODAY, -3), todayDone: true })).streak).toBe(4);
});

test('today not yet done is open, not missed', () => {
  expect(settle(history({})).days.at(-1)).toEqual({ day: TODAY, state: 'open' });
});

test('the strip is the last 7 days, ending today', () => {
  expect(settle(history({})).days.map((d) => d.day)).toEqual(
    [6, 5, 4, 3, 2, 1, 0].map((back) => addDays(TODAY, -back)),
  );
});

test('a missed day uses a rest day and keeps the streak going without adding to it', () => {
  const yesterday = addDays(TODAY, -1);
  const result = settle(history({ missed: [yesterday], firstDay: addDays(TODAY, -3) }));

  expect(result.streak).toBe(2);
  expect(result.restDays).toEqual([yesterday]);
  expect(result.days.at(-2)).toEqual({ day: yesterday, state: 'rest', coveredBy: 'restDay' });
  expect(result.restDaysLeft).toBe(0);
});

test('a rest day already used is not spent again', () => {
  const yesterday = addDays(TODAY, -1);

  expect(settle(history({ missed: [yesterday] }), [yesterday]).restDays).toEqual([yesterday]);
});

test('the second missed day in a week, with one rest day, ends the streak', () => {
  const result = settle(history({ missed: [addDays(TODAY, -1), addDays(TODAY, -2)] }));

  expect(result.streak).toBe(0);
  expect(result.restDays).toEqual([addDays(TODAY, -1)]);
});

test('each week has its own rest day', () => {
  const sunday = addDays(MONDAY, -1);
  const result = settle(history({ missed: [MONDAY, sunday], firstDay: addDays(TODAY, -10) }));

  expect(result.restDays).toEqual([MONDAY, sunday]);
  expect(result.streak).toBe(10 - 2);
});

test('with no rest days allowed, a missed day ends the streak', () => {
  const result = settle(history({ missed: [addDays(TODAY, -2)] }), [], 0);

  expect(result.streak).toBe(1);
  expect(result.restDays).toEqual([]);
});

test('a covered day that has since been logged gets its rest day back', () => {
  const yesterday = addDays(TODAY, -1);
  const result = settle(history({ firstDay: addDays(TODAY, -3) }), [yesterday]);

  expect(result.restDays).toEqual([]);
  expect(result.streak).toBe(3);
});

test('with no habits there is no streak', () => {
  const result = settle(() => 'none');

  expect(result.streak).toBe(0);
  expect(result.days.every((day) => day.state === 'none')).toBe(true);
});

describe('streak freezes', () => {
  const twoDaysAgo = addDays(TODAY, -2);
  const yesterday = addDays(TODAY, -1);
  const freeze = (boughtOn: LocalDate, id = 'f1') => ({ id, boughtOn, usedOn: null });
  const settleWith = (
    missed: LocalDate[],
    freezes: { id: string; boughtOn: LocalDate; usedOn: LocalDate | null }[],
  ) =>
    settleStreak({
      today: TODAY,
      allowance: 1,
      restDays: [],
      freezes,
      dayStatus: history({ missed }),
    });

  test('a freeze covers a missed day only once the week has no rest days left', () => {
    const result = settleWith([yesterday, twoDaysAgo], [freeze(MONDAY)]);

    expect(result.restDays).toEqual([yesterday]);
    expect(result.freezes).toEqual([{ id: 'f1', boughtOn: MONDAY, usedOn: twoDaysAgo }]);
    expect(result.days.at(-3)).toEqual({ day: twoDaysAgo, state: 'rest', coveredBy: 'freeze' });
    expect(result.streak).toBe(30 - 2);
  });

  test('a freeze held while rest days remain stays held', () => {
    expect(settleWith([yesterday], [freeze(MONDAY)]).freezes[0]!.usedOn).toBeNull();
  });

  test('a freeze bought today does not cover yesterday', () => {
    const result = settleWith([yesterday, twoDaysAgo], [freeze(TODAY)]);

    expect(result.freezes[0]!.usedOn).toBeNull();
    expect(result.streak).toBe(0);
  });

  test('the oldest freeze is used first', () => {
    const result = settleWith(
      [yesterday, twoDaysAgo],
      [freeze(MONDAY, 'old'), freeze(MONDAY, 'new')],
    );

    expect(result.freezes.map((f) => f.usedOn)).toEqual([twoDaysAgo, null]);
  });

  test('a freeze already used is not spent again', () => {
    const used = { id: 'f1', boughtOn: MONDAY, usedOn: twoDaysAgo };
    const result = settleWith([yesterday, twoDaysAgo], [used, freeze(MONDAY, 'f2')]);

    expect(result.freezes.map((f) => f.usedOn)).toEqual([twoDaysAgo, null]);
  });

  test('a frozen day logged later gets its freeze back', () => {
    const used = { id: 'f1', boughtOn: MONDAY, usedOn: twoDaysAgo };

    expect(settleWith([], [used]).freezes[0]!.usedOn).toBeNull();
  });

  test("the input freezes aren't changed", () => {
    const freezes = [freeze(MONDAY)];
    settleWith([yesterday, twoDaysAgo], freezes);

    expect(freezes[0]!.usedOn).toBeNull();
  });
});
