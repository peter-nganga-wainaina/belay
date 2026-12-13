import * as SecureStore from 'expo-secure-store';

import { type LocalDate } from '@/time/localDate';

import { parseAcknowledged, type StreakNoticeStore } from './streakNotices';

const KEY = 'belay.streak-safe-acknowledged';

/** The "streak is safe" note last acknowledged on this phone. */
export class SecureStoreStreakNotices implements StreakNoticeStore {
  async lastAcknowledged(): Promise<LocalDate | null> {
    try {
      return parseAcknowledged(await SecureStore.getItemAsync(KEY));
    } catch (caught) {
      console.error('Could not read the acknowledged streak note', caught);
      return null;
    }
  }

  async acknowledge(day: LocalDate): Promise<void> {
    await SecureStore.setItemAsync(KEY, day);
  }
}
