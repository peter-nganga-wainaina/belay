import { Stack } from 'expo-router';

import { useTheme } from '@/theme/useTheme';

// Opening a goal from a link or a new goal still puts the list underneath, so Back and a
// tap on the Goals tab return to it.
export const unstable_settings = { anchor: 'index' };

/** The goal list and each goal's mountain, keeping the tab bar in view. */
export default function GoalsLayout() {
  const palette = useTheme();
  return (
    <Stack
      screenOptions={{ headerShown: false, contentStyle: { backgroundColor: palette.ground } }}
    />
  );
}
