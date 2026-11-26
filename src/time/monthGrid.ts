// The month calendar behind "Pick a date": plain dates laid out in Monday-first weeks.

import { addDays, type LocalDate, parseLocalDate } from './localDate';

/** A calendar month as "YYYY-MM". */
export type Month = string;

const titleFormat = new Intl.DateTimeFormat('en-US', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

/** The month a date falls in. */
export const monthOf = (date: LocalDate): Month => date.slice(0, 7);

/** "December 2026". */
export const monthTitle = (month: Month) => titleFormat.format(parseLocalDate(`${month}-01`));

/** The month `months` before or after `month`. */
export function shiftMonth(month: Month, months: number): Month {
  const [year, monthNumber] = month.split('-').map(Number);
  const shifted = new Date(Date.UTC(year, monthNumber - 1 + months, 1));
  return shifted.toISOString().slice(0, 7);
}

/** Weeks of seven days, Monday first; blanks (null) pad the first and last week. */
export function monthGrid(month: Month): (LocalDate | null)[][] {
  const first = `${month}-01`;
  const mondayOffset = (new Date(parseLocalDate(first)).getUTCDay() + 6) % 7;
  const days: (LocalDate | null)[] = Array(mondayOffset).fill(null);
  for (let day = first; monthOf(day) === month; day = addDays(day, 1)) days.push(day);
  while (days.length % 7 !== 0) days.push(null);
  return Array.from({ length: days.length / 7 }, (_, week) => days.slice(week * 7, week * 7 + 7));
}
