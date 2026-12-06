import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { useAuth } from '@/auth/AuthProvider';
import { useServices } from '@/services/ServicesContext';

/** Long enough to gather one action's saves (a tick and its streak) into one redraw. */
const REDRAW_DELAY_MS = 1000;

/**
 * Keeps the home-screen widget in step with the app: it's redrawn after any change the user
 * saves, when they sign in or out, and when they leave the app, which also picks up changes
 * that arrived live from elsewhere. Between visits the widget refreshes itself.
 */
export function useHomeScreenWidgetSync(): void {
  const { homeScreenWidget } = useServices();
  const queryClient = useQueryClient();
  const { state } = useAuth();
  const isAvailable = homeScreenWidget.isAvailable;

  useEffect(() => {
    if (!isAvailable) return;
    void homeScreenWidget.refresh();
  }, [homeScreenWidget, isAvailable, state.status]);

  useEffect(() => {
    if (!isAvailable) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const unsubscribe = queryClient.getMutationCache().subscribe((event) => {
      if (event.type !== 'updated' || event.mutation.state.status !== 'success') return;
      clearTimeout(timer);
      timer = setTimeout(() => void homeScreenWidget.refresh(), REDRAW_DELAY_MS);
    });
    const appState = AppState.addEventListener('change', (next) => {
      if (next === 'background') void homeScreenWidget.refresh();
    });
    return () => {
      clearTimeout(timer);
      unsubscribe();
      appState.remove();
    };
  }, [homeScreenWidget, isAvailable, queryClient]);
}
