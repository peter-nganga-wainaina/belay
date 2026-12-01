import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { Linking } from 'react-native';

import { useServices } from '@/services/ServicesContext';

import { type ApkUpdate } from './AppUpdates';

const KEY = ['apkUpdate'];

/**
 * A newer Android build, checked once per launch. "Later" forgets it until the app is next
 * opened; "Update" opens the APK's download, which Android then offers to install.
 */
export function useApkUpdate() {
  const { appUpdates } = useServices();
  const queryClient = useQueryClient();
  const query = useQuery<ApkUpdate | null>({
    queryKey: KEY,
    queryFn: () => appUpdates.check(),
    staleTime: Infinity,
    // A failed check just means no offer this time; it isn't worth retrying or showing.
    retry: false,
  });

  useEffect(() => {
    if (query.error) console.warn('Checking for an app update failed', query.error);
  }, [query.error]);

  const update = query.data ?? null;
  return {
    update,
    install: () => {
      if (update) void Linking.openURL(update.downloadUrl);
    },
    later: () => queryClient.setQueryData(KEY, null),
  };
}
