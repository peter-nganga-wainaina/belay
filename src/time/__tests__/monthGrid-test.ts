import { monthGrid, monthTitle, shiftMonth } from '../monthGrid';

describe('monthGrid', () => {
  test('starts weeks on Monday, with blanks before the first day', () => {
    const weeks = monthGrid('2026-03');
    expect(weeks[0]).toEqual([null, null, null, null, null, null, '2026-03-01']);
    expect(weeks[1][0]).toBe('2026-03-02');
  });

  test('ends on the last day, padding the final week with blanks', () => {
    const weeks = monthGrid('2026-03');
    expect(weeks.at(-1)).toEqual(['2026-03-30', '2026-03-31', null, null, null, null, null]);
    expect(weeks.flat().filter(Boolean)).toHaveLength(31);
  });

  test('knows February in a leap year', () => {
    expect(monthGrid('2028-02').flat().filter(Boolean).at(-1)).toBe('2028-02-29');
  });
});

describe('shiftMonth', () => {
  test('moves across year ends both ways', () => {
    expect(shiftMonth('2026-12', 1)).toBe('2027-01');
    expect(shiftMonth('2026-01', -1)).toBe('2025-12');
  });
});

describe('monthTitle', () => {
  test('names the month and year', () => {
    expect(monthTitle('2026-12')).toBe('December 2026');
  });
});
