import { isValidTimeZone } from '@/time/timeZones';

import { MAX_NAME_LENGTH, MAX_REST_DAYS_PER_WEEK, type ProfileChanges } from './Profile';

/**
 * `changes` ready to save, with the name trimmed. Throws on a blank or over-long name, an
 * unknown time zone or rest days outside 0 to 3, the same limits the database enforces.
 */
export function checkProfileChanges(changes: ProfileChanges): ProfileChanges {
  const checked = { ...changes };
  if (checked.name !== undefined) {
    checked.name = checked.name.trim();
    if (checked.name.length === 0 || checked.name.length > MAX_NAME_LENGTH) {
      throw new Error(`A name needs 1 to ${MAX_NAME_LENGTH} characters`);
    }
  }
  if (checked.timeZone !== undefined && !isValidTimeZone(checked.timeZone)) {
    throw new Error(`Unknown time zone: ${checked.timeZone}`);
  }
  const restDays = checked.restDaysPerWeek;
  if (
    restDays !== undefined &&
    (!Number.isInteger(restDays) || restDays < 0 || restDays > MAX_REST_DAYS_PER_WEEK)
  ) {
    throw new Error(`Rest days per week must be 0 to ${MAX_REST_DAYS_PER_WEEK}`);
  }
  return checked;
}
