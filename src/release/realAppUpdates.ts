import * as Application from 'expo-application';
import { Platform } from 'react-native';

import { type AppUpdates, NoAppUpdates } from './AppUpdates';
import { GitHubAppUpdates } from './GitHubAppUpdates';

/**
 * Only an installed Android release build updates from an APK. Development builds and Expo Go
 * report their own version, not Belay's. The repository (owner/name) is an EAS variable rather
 * than code, and builds without it simply never offer an update.
 */
export function realAppUpdates(): AppUpdates {
  const repository = process.env.EXPO_PUBLIC_RELEASES_REPO;
  const installedVersion = Application.nativeApplicationVersion;
  if (Platform.OS !== 'android' || __DEV__ || !repository || !installedVersion) {
    return new NoAppUpdates();
  }
  return new GitHubAppUpdates({
    latestReleaseUrl: `https://api.github.com/repos/${repository}/releases/latest`,
    installedVersion,
    fetch: (url) => fetch(url, { headers: { Accept: 'application/vnd.github+json' } }),
  });
}
