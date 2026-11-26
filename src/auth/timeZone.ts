import { getCalendars } from 'expo-localization';

function isValidTimeZone(zone: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: zone });
    return true;
  } catch {
    return false;
  }
}

/**
 * The first candidate that is a real IANA zone, else UTC. Devices can report no zone or a
 * non-IANA one, and the database rejects anything it doesn't recognise.
 */
export function chooseTimeZone(candidates: readonly (string | null | undefined)[]): string {
  return candidates.find((zone): zone is string => !!zone && isValidTimeZone(zone)) ?? 'UTC';
}

/** The device's time zone, for a new user's profile. They can change it in Settings. */
export function deviceTimeZone(): string {
  return chooseTimeZone([
    getCalendars()[0]?.timeZone,
    Intl.DateTimeFormat().resolvedOptions().timeZone,
  ]);
}
