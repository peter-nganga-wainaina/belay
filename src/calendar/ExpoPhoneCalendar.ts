// The legacy API, as its "New event" form works in Expo Go; the newer one needs a development
// build. On iOS 17 and later, and on Android, the form needs no calendar permission.
import { createEventInCalendarAsync, Frequency } from 'expo-calendar/legacy';

import { type CalendarEvent } from './calendarEvents';
import { type PhoneCalendar } from './PhoneCalendar';

export class ExpoPhoneCalendar implements PhoneCalendar {
  readonly isAvailable = true;

  async addEvent(event: CalendarEvent): Promise<void> {
    // Whether the user saves or cancels the form is theirs to decide, so the result isn't read.
    await createEventInCalendarAsync({
      title: event.title,
      startDate: event.start,
      endDate: event.end,
      timeZone: event.timeZone,
      notes: event.notes,
      recurrenceRule: event.repeatsDaily ? { frequency: Frequency.DAILY } : null,
    });
  }
}

/** The web has no phone calendar, so its buttons are left out. */
export class UnavailablePhoneCalendar implements PhoneCalendar {
  readonly isAvailable = false;

  async addEvent(): Promise<void> {
    throw new Error('There is no phone calendar on the web');
  }
}
