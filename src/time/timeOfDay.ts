// Stepping a 24-hour "HH:MM" time and habit lengths, for the add sheet's steppers.

/** A local time of day, 'HH:MM' (24-hour), in the owner's time zone. */
export type TimeOfDay = string;

/** Whether `text` is a 24-hour 'HH:MM' time. */
export const isTimeOfDay = (text: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(text);

export type TimePart = 'hour' | 'minute';
export type Step = 1 | -1;

// Five-minute steps keep any minute within eleven taps.
const MINUTE_STEP = 5;
const MAX_LENGTH_MINUTES = 8 * 60;

const pad = (value: number) => String(value).padStart(2, '0');
const wrap = (value: number, size: number) => ((value % size) + size) % size;

/** `time` with its hour moved by one, or its minutes by five, wrapping within that part. */
export function stepTime(time: string, part: TimePart, step: Step): string {
  const [hours, minutes] = time.split(':').map(Number);
  if (part === 'hour') return `${pad(wrap(hours + step, 24))}:${pad(minutes)}`;
  const onGrid =
    step === 1
      ? Math.floor(minutes / MINUTE_STEP) * MINUTE_STEP + MINUTE_STEP
      : Math.ceil(minutes / MINUTE_STEP) * MINUTE_STEP - MINUTE_STEP;
  return `${pad(hours)}:${pad(wrap(onGrid, 60))}`;
}

/** "45 min", "1 hr", "1 hr 30". */
export function lengthLabel(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest} min`;
  return rest === 0 ? `${hours} hr` : `${hours} hr ${rest}`;
}

const isLength = (minutes: number) => minutes >= MINUTE_STEP && minutes <= MAX_LENGTH_MINUTES;

/**
 * A habit length with its hours moved by one or its minutes by five (wrapping within the
 * hour), kept between five minutes and eight hours by skipping values outside that range.
 */
export function stepLength(minutes: number, part: TimePart, step: Step): number {
  if (part === 'hour') {
    const next = minutes + step * 60;
    return isLength(next) ? next : minutes;
  }
  const hours = Math.floor(minutes / 60);
  let rest = minutes % 60;
  for (let tries = 0; tries < 60 / MINUTE_STEP; tries++) {
    rest = wrap(rest + step * MINUTE_STEP, 60);
    if (isLength(hours * 60 + rest)) return hours * 60 + rest;
  }
  return minutes;
}
