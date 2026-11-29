import { type CalendarEvent } from './calendarEvents';

/** The phone's own calendar app, reached through its prefilled "New event" form. */
export interface PhoneCalendar {
  /** False where there's no calendar to open (the web), so its buttons are left out. */
  readonly isAvailable: boolean;
  /** Opens the form with the event filled in. The user saves it there, or doesn't. */
  addEvent(event: CalendarEvent): Promise<void>;
}
