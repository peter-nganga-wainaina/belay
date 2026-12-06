import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useAuth } from '@/auth/AuthProvider';
import { authErrorMessage } from '@/auth/authErrorMessage';
import { AppText } from '@/components/AppText';
import { FormError } from '@/components/FormScreen';
import { PressButton } from '@/components/PressButton';
import { Screen } from '@/components/Screen';
import { SettingsGroup, SettingsRow } from '@/components/SettingsRow';
import { useNotificationSettings } from '@/notifications/useNotificationSettings';
import { forgetThisPhone } from '@/notifications/thisPhone';
import { usePartnership } from '@/partnership/usePartnership';
import { useProfile } from '@/profile/useProfile';
import { useServices } from '@/services/ServicesContext';
import { notificationsSummary, partnerSummary } from '@/settings/summaries';
import { timeZoneLabel } from '@/time/timeZones';
import { useTheme } from '@/theme/useTheme';
import { widgetSummary } from '@/widget/widgetPreferences';
import { useWidgetPreferences } from '@/widget/useWidgetPreferences';

/** The Settings list: who you are, then a row for each page of settings, then signing out. */
export default function SettingsScreen() {
  const profile = useProfile().data;
  const notifications = useNotificationSettings().data;
  const partnership = usePartnership().data;
  const widget = useWidgetPreferences().data;
  const version = Constants.expoConfig?.version;
  const hasHomeScreenWidget = useServices().homeScreenWidget.isAvailable;

  return (
    <Screen title="Settings">
      {profile ? <WhoYouAre name={profile.name} timeZone={profile.timeZone} /> : null}
      <SettingsGroup>
        <SettingsRow
          icon="person"
          title="Profile"
          summary="Name, time zone, rest days"
          onPress={() => router.push('/settings/profile')}
        />
        <SettingsRow
          icon="bell"
          title="Notifications"
          summary={notifications ? notificationsSummary(notifications) : undefined}
          onPress={() => router.push('/settings/notifications')}
        />
        <SettingsRow
          icon="people"
          title="Partner"
          summary={partnership ? partnerSummary(partnership) : undefined}
          onPress={() => router.push('/settings/partner')}
          isLast={!hasHomeScreenWidget}
        />
        {hasHomeScreenWidget ? (
          <SettingsRow
            icon="widget"
            title="Home-screen widget"
            summary={widget ? widgetSummary(widget) : undefined}
            onPress={() => router.push('/settings/widget')}
            isLast
          />
        ) : null}
      </SettingsGroup>
      <SignOut />
      {version ? (
        <AppText muted size={12} style={styles.version}>
          Belay {version}
        </AppText>
      ) : null}
    </Screen>
  );
}

function WhoYouAre({ name, timeZone }: { name: string; timeZone: string }) {
  const palette = useTheme();
  return (
    <View style={[styles.card, { borderColor: palette.line }]}>
      <View style={[styles.initial, { backgroundColor: palette.maroon }]}>
        <AppText weight="bold" size={20} style={{ color: palette.onBrand }}>
          {name.slice(0, 1).toUpperCase()}
        </AppText>
      </View>
      <View style={styles.grow}>
        <AppText weight="bold" size={17}>
          {name}
        </AppText>
        <AppText muted size={13}>
          {timeZoneLabel(timeZone)}
        </AppText>
      </View>
    </View>
  );
}

function SignOut() {
  const { auth } = useAuth();
  const { reminders, pushToken, pushTokens } = useServices();
  const [error, setError] = useState<string | null>(null);

  async function signOut() {
    setError(null);
    // Signing out goes ahead even if this fails (offline, say): the next user to sign in on this
    // phone takes its token anyway.
    await forgetThisPhone({ notifications: reminders, pushToken, pushTokens }).catch(
      (caught: unknown) => console.error('Could not forget this phone before signing out', caught),
    );
    try {
      await auth.signOut();
    } catch (caught) {
      setError(authErrorMessage(caught));
    }
  }

  return (
    <View style={styles.section}>
      <FormError message={error} />
      <PressButton label="Sign out" variant="ghost" onPress={signOut} />
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 10 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 2,
    borderBottomWidth: 6,
    borderRadius: 22,
    padding: 14,
  },
  initial: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  grow: { flex: 1, gap: 2 },
  version: { textAlign: 'center' },
});
