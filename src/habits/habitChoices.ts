import { type TimeOfDay } from './Habit';
import { timeLabel } from './todayHabits';

// Preset reminder times stand in for a time picker: React Native has none built in that
// also works in the web preview. A picker can replace these without touching storage.
export const REMINDER_TIMES: readonly { label: string; value: TimeOfDay }[] = [
  '06:00',
  '07:00',
  '08:00',
  '12:00',
  '18:00',
  '19:00',
  '20:00',
  '21:00',
].map((time) => ({ label: timeLabel(time), value: time }));

export const DEFAULT_REMINDER_TIME: TimeOfDay = '19:00';

export const DURATIONS: readonly { label: string; value: number | null }[] = [
  { label: 'Any length', value: null },
  ...[5, 10, 20, 30, 60].map((minutes) => ({ label: `${minutes} min`, value: minutes })),
];
