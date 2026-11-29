import {
  addNotificationResponseReceivedListener,
  clearLastNotificationResponseAsync,
  getLastNotificationResponseAsync,
} from 'expo-notifications';

import { type NotificationTaps } from './NotificationTaps';

/** Notification taps on a phone. Checked on a phone, not in unit tests. */
export class ExpoNotificationTaps implements NotificationTaps {
  subscribe(onTap: (data: unknown) => void): () => void {
    const subscription = addNotificationResponseReceivedListener((response) =>
      onTap(response.notification.request.content.data),
    );
    // A tap that launched the app came before anyone was listening. It is cleared once handled,
    // or it would open its screen again on every later launch.
    getLastNotificationResponseAsync()
      .then(async (response) => {
        if (!response) return;
        await clearLastNotificationResponseAsync();
        onTap(response.notification.request.content.data);
      })
      .catch((error: unknown) => console.error('Could not read the tap that opened Belay', error));
    return () => subscription.remove();
  }
}

/** The web preview has no notifications to tap. */
export class NoNotificationTaps implements NotificationTaps {
  subscribe(): () => void {
    return () => {};
  }
}
