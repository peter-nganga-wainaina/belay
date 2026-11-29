import { type CalendarEvent } from './calendarEvents';
import { type PhoneCalendar } from './PhoneCalendar';

/** Records the events it was asked to open, as if each form were saved. */
export class FakePhoneCalendar implements PhoneCalendar {
  readonly added: CalendarEvent[] = [];
  /** Set to make the next forms fail to open, as a busy or refused calendar does. */
  failure: Error | null = null;

  constructor(readonly isAvailable = true) {}

  async addEvent(event: CalendarEvent): Promise<void> {
    if (!this.isAvailable) throw new Error('There is no calendar here');
    if (this.failure) throw this.failure;
    this.added.push(event);
  }
}
