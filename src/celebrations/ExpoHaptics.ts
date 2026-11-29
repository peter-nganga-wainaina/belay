import { notificationAsync, NotificationFeedbackType } from 'expo-haptics';

import { type Haptics } from './Haptics';

/** On the web, expo-haptics vibrates where the browser can, and does nothing where it can't. */
export class ExpoHaptics implements Haptics {
  success(): void {
    notificationAsync(NotificationFeedbackType.Success).catch((error) =>
      console.warn('Could not buzz', error),
    );
  }
}
