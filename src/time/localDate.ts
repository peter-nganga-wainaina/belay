// Calendar days in a given IANA time zone. A "day" in Belay is always the owner's local day,
// and the two users can be more than 11 hours apart, so nothing here uses the device's zone.

/** A calendar day, 'YYYY-MM-DD', in some time zone. */
export type LocalDate = string;

const DAY_MS = 24 * 60 * 60 * 1000;

function wallClock(instant: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(instant);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((part) => part.type === type)?.value);
  return {
    year: get('year'),
    month: get('month'),
    day: get('day'),
    hour: get('hour'),
    minute: get('minute'),
    second: get('second'),
  };
}

const pad = (value: number) => String(value).padStart(2, '0');

/** The calendar day of `instant` in `timeZone`, as 'YYYY-MM-DD'. */
export function localDate(instant: Date, timeZone: string): LocalDate {
  const { year, month, day } = wallClock(instant, timeZone);
  return `${year}-${pad(month)}-${pad(day)}`;
}

/** The wall-clock time of `instant` in `timeZone`, as 'HH:MM'. */
export function localTime(instant: Date, timeZone: string): string {
  const { hour, minute } = wallClock(instant, timeZone);
  return `${pad(hour)}:${pad(minute)}`;
}

/** Milliseconds the zone's clock is ahead of UTC at `instant`. */
function utcOffsetMs(instant: Date, timeZone: string): number {
  const { year, month, day, hour, minute, second } = wallClock(instant, timeZone);
  const wallAsUtc = Date.UTC(year, month - 1, day, hour, minute, second);
  return wallAsUtc - Math.floor(instant.getTime() / 1000) * 1000;
}

/** The instant the local day containing `now` began in `timeZone`. */
export function startOfLocalDay(now: Date, timeZone: string): Date {
  return instantAt(localDate(now, timeZone), '00:00', timeZone);
}

/**
 * The instant the clock in `timeZone` reads `time` ('HH:MM') on `day`. A time the clocks skip
 * (daylight saving starting) lands the length of the gap later.
 */
export function instantAt(day: LocalDate, time: string, timeZone: string): Date {
  const [hours, minutes] = time.split(':').map(Number);
  const wallAsUtc = parseLocalDate(day) + (hours * 60 + minutes) * 60 * 1000;
  // The offset at that wall time can differ from the offset at a first guess (daylight saving),
  // so take the offset at the first estimate, then correct once with the offset at the result.
  const estimate = wallAsUtc - utcOffsetMs(new Date(wallAsUtc), timeZone);
  return new Date(wallAsUtc - utcOffsetMs(new Date(estimate), timeZone));
}

/** Milliseconds since the epoch of the UTC midnight that starts `date`. */
export function parseLocalDate(date: LocalDate): number {
  const [year, month, day] = date.split('-').map(Number);
  return Date.UTC(year, month - 1, day);
}

/** `date` moved by `days` calendar days. */
export function addDays(date: LocalDate, days: number): LocalDate {
  return new Date(parseLocalDate(date) + days * DAY_MS).toISOString().slice(0, 10);
}

/** The Monday starting the week that holds `day`. Weeks run Monday to Sunday. */
export function weekStart(day: LocalDate): LocalDate {
  const weekday = new Date(parseLocalDate(day)).getUTCDay(); // 0 is Sunday
  return addDays(day, -((weekday + 6) % 7));
}

/** Whole calendar days from `from` to `to` (negative if `to` is earlier). */
export function daysBetween(from: LocalDate, to: LocalDate): number {
  return Math.round((parseLocalDate(to) - parseLocalDate(from)) / DAY_MS);
}

/** "Tuesday, March 10": the day `now` falls on in `timeZone`, in English for now. */
export function longDate(now: Date, timeZone: string): string {
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    timeZone,
  }).format(now);
}
