import { type LocalReminders, type NotificationPermission } from './LocalReminders';
import { type Reminder } from './reminderPlan';

/** A phone's waiting reminders in memory. Asking settles an undetermined permission as told. */
export class FakeLocalReminders implements LocalReminders {
  waiting: Reminder[] = [];
  timesAsked = 0;

  constructor(
    private current: NotificationPermission = 'granted',
    private readonly answer: 'granted' | 'denied' = 'granted',
  ) {}

  async permission(): Promise<NotificationPermission> {
    return this.current;
  }

  async requestPermission(): Promise<NotificationPermission> {
    if (this.current === 'undetermined') {
      this.timesAsked += 1;
      this.current = this.answer;
    }
    return this.current;
  }

  async replaceAll(reminders: readonly Reminder[]): Promise<void> {
    this.waiting = [...reminders];
  }
}
