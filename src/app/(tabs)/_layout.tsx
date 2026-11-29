import { Tabs } from 'expo-router';

import { TabBar } from '@/components/TabBar';
import { useLiveUpdates } from '@/live/useLiveUpdates';
import { useOpenTappedNotifications } from '@/notifications/useOpenTappedNotifications';
import { usePushRegistration } from '@/notifications/usePushRegistration';
import { useReminderScheduling } from '@/notifications/useReminderScheduling';

// The tabs are mounted for as long as the user is signed in, sheets included, so they listen, keep
// reminders in step, register the phone for pushes and open tapped notifications here.
export default function TabLayout() {
  useLiveUpdates();
  useReminderScheduling();
  usePushRegistration();
  useOpenTappedNotifications();
  return (
    <Tabs tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index" options={{ title: 'Today' }} />
      <Tabs.Screen name="goals" options={{ title: 'Goals' }} />
      <Tabs.Screen name="together" options={{ title: 'Together' }} />
      <Tabs.Screen name="settings" options={{ title: 'Settings' }} />
    </Tabs>
  );
}
