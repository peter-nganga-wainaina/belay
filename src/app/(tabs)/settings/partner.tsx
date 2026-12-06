import { BackLink } from '@/components/BackLink';
import { PartnerSettings } from '@/components/PartnerSettings';
import { Screen } from '@/components/Screen';

export default function PartnerSettingsScreen() {
  return (
    <Screen title="Partner" above={<BackLink label="Settings" fallback="/settings" />}>
      <PartnerSettings />
    </Screen>
  );
}
