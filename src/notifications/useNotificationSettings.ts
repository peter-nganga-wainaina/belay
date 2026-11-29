import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useSignedInUser } from '@/auth/useSignedInUser';
import { useServices } from '@/services/ServicesContext';

import { type NotificationSettingsChanges, type QuietHours } from './NotificationSettings';

const notificationSettingsKey = (userId: string) => ['notificationSettings', userId] as const;

export function useNotificationSettings() {
  const { notificationSettings } = useServices();
  const { id } = useSignedInUser();
  return useQuery({
    queryKey: notificationSettingsKey(id),
    queryFn: () => notificationSettings.getMine(),
  });
}

export function useUpdateNotificationSettings() {
  const { notificationSettings } = useServices();
  const { id } = useSignedInUser();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (changes: NotificationSettingsChanges) => notificationSettings.updateMine(changes),
    onSuccess: (saved) => queryClient.setQueryData(notificationSettingsKey(id), saved),
  });
}

/** Quiet hours a habit reminder could fall in: none while reminders are off or still loading. */
export function useReminderQuietHours(): QuietHours | undefined {
  const settings = useNotificationSettings().data;
  return settings?.remindersOn ? settings.quietHours : undefined;
}
