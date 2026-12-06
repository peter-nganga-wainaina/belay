import { BackLink } from '@/components/BackLink';
import { NotificationSettingsSection } from '@/components/NotificationSettingsSection';
import { Screen } from '@/components/Screen';

export default function NotificationSettingsScreen() {
  return (
    <Screen title="Notifications" above={<BackLink label="Settings" fallback="/settings" />}>
      <NotificationSettingsSection />
    </Screen>
  );
}
