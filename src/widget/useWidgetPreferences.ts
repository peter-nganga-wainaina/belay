import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useServices } from '@/services/ServicesContext';

import { type WidgetPreferences } from './widgetPreferences';

// Kept on this phone, not per account, so the key needs no user id.
const widgetPreferencesKey = ['widget-preferences'] as const;

/** What this phone's widget lists. */
export function useWidgetPreferences() {
  const { widgetPreferences } = useServices();
  return useQuery({ queryKey: widgetPreferencesKey, queryFn: () => widgetPreferences.load() });
}

/** Saves what the widget lists, then redraws it so the home screen matches straight away. */
export function useSaveWidgetPreferences() {
  const { widgetPreferences, homeScreenWidget } = useServices();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (preferences: WidgetPreferences) => {
      await widgetPreferences.save(preferences);
      return preferences;
    },
    onSuccess: (saved) => {
      queryClient.setQueryData(widgetPreferencesKey, saved);
      void homeScreenWidget.refresh();
    },
  });
}
