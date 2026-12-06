import { Stack } from 'expo-router';

import { useTheme } from '@/theme/useTheme';

// Opening a settings page from a link still puts the list underneath, so Back and a tap on the
// Settings tab return to it.
export const unstable_settings = { anchor: 'index' };

/** The Settings list and the page each row opens, keeping the tab bar in view. */
export default function SettingsLayout() {
  const palette = useTheme();
  return (
    <Stack
      screenOptions={{ headerShown: false, contentStyle: { backgroundColor: palette.ground } }}
    />
  );
}
