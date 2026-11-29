import { router } from 'expo-router';
import { useEffect } from 'react';

import { useServices } from '@/services/ServicesContext';

import { screenForTap } from './screenForTap';

/** While signed in, a tapped notification opens its screen: Today for reminders, Together for pushes. */
export function useOpenTappedNotifications(): void {
  const { notificationTaps } = useServices();
  useEffect(
    () =>
      notificationTaps.subscribe((data) => {
        const screen = screenForTap(data);
        if (screen) router.navigate(screen);
      }),
    [notificationTaps],
  );
}
