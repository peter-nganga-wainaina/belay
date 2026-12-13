import { type LocalDate } from '@/time/localDate';

import { type StreakNoticeStore } from './streakNotices';

export class FakeStreakNotices implements StreakNoticeStore {
  acknowledged: LocalDate | null = null;

  async lastAcknowledged(): Promise<LocalDate | null> {
    return this.acknowledged;
  }

  async acknowledge(day: LocalDate): Promise<void> {
    this.acknowledged = day;
  }
}
