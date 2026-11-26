/** Whether `zone` is an IANA time zone this device knows, such as "Europe/London". */
export function isValidTimeZone(zone: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: zone });
    return true;
  } catch {
    return false;
  }
}

const normalise = (text: string) => text.trim().toLowerCase().replace(/[_/]/g, ' ');

/**
 * Zones whose name contains `query`, so "new york" finds America/New_York. A valid zone name
 * typed exactly is offered even if `zones` lacks it, since some devices can't list zones.
 */
export function searchTimeZones(query: string, zones: readonly string[], limit = 8): string[] {
  const wanted = normalise(query);
  if (wanted.length === 0) return [];
  const matches = zones.filter((zone) => normalise(zone).includes(wanted));
  const typed = query.trim();
  if (!matches.includes(typed) && isValidTimeZone(typed) && typed.includes('/')) {
    matches.unshift(typed);
  }
  return matches.slice(0, limit);
}

/** "New York (America)" for "America/New_York". */
export function timeZoneLabel(zone: string): string {
  const parts = zone.split('/');
  if (parts.length === 1) return zone;
  const place = parts.slice(1).join(' / ').replace(/_/g, ' ');
  return `${place} (${parts[0]})`;
}

/** Every zone this device can list; empty where Intl can't list them. */
export function knownTimeZones(): string[] {
  const intl = Intl as typeof Intl & { supportedValuesOf?: (key: 'timeZone') => string[] };
  return intl.supportedValuesOf?.('timeZone') ?? [];
}
