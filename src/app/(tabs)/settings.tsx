import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { useAuth } from '@/auth/AuthProvider';
import { authErrorMessage } from '@/auth/authErrorMessage';
import { deviceTimeZone } from '@/auth/timeZone';
import { AppText } from '@/components/AppText';
import { ChoiceChips } from '@/components/ChoiceChips';
import { FormError } from '@/components/FormScreen';
import { NotificationSettingsSection } from '@/components/NotificationSettingsSection';
import { PartnerSettings } from '@/components/PartnerSettings';
import { PressButton } from '@/components/PressButton';
import { Screen } from '@/components/Screen';
import { SectionHeader } from '@/components/SectionHeader';
import { TextField } from '@/components/TextField';
import { MAX_NAME_LENGTH, MAX_REST_DAYS_PER_WEEK, type Profile } from '@/profile/Profile';
import { forgetThisPhone } from '@/notifications/thisPhone';
import { useProfile, useUpdateProfile } from '@/profile/useProfile';
import { useServices } from '@/services/ServicesContext';
import { knownTimeZones, searchTimeZones, timeZoneLabel } from '@/time/timeZones';
import { useTheme } from '@/theme/useTheme';

const REST_DAY_CHOICES = Array.from({ length: MAX_REST_DAYS_PER_WEEK + 1 }, (_, days) => ({
  label: String(days),
  value: days,
}));

export default function SettingsScreen() {
  const palette = useTheme();
  const profile = useProfile();

  return (
    <Screen title="Settings">
      {profile.isError ? (
        <>
          <FormError message="Couldn't load your details. Check your connection and try again." />
          <PressButton label="Try again" variant="ghost" onPress={() => profile.refetch()} />
        </>
      ) : null}
      {profile.data ? (
        <ProfileSettings profile={profile.data} />
      ) : profile.isPending ? (
        <ActivityIndicator accessibilityLabel="Loading" color={palette.accent} />
      ) : null}
      <NotificationSettingsSection />
      <PartnerSettings />
      <SignOut />
    </Screen>
  );
}

function ProfileSettings({ profile }: { profile: Profile }) {
  const update = useUpdateProfile();
  const [name, setName] = useState(profile.name);
  const [savedName, setSavedName] = useState<string | null>(null);
  const trimmed = name.trim();
  const canSaveName =
    trimmed.length > 0 && trimmed.length <= MAX_NAME_LENGTH && trimmed !== profile.name;

  return (
    <>
      {update.isError ? (
        <FormError message="That didn't save. Check your connection and try again." />
      ) : null}

      <View style={styles.section}>
        <SectionHeader title="Profile" />
        <TextField
          label="Your name"
          value={name}
          onChangeText={(text) => {
            setName(text);
            setSavedName(null);
          }}
          maxLength={MAX_NAME_LENGTH}
          returnKeyType="done"
        />
        <View style={styles.saveRow}>
          <PressButton
            label="Save name"
            disabled={!canSaveName || update.isPending}
            onPress={() =>
              update.mutate({ name: trimmed }, { onSuccess: (saved) => setSavedName(saved.name) })
            }
          />
          {savedName !== null && savedName === profile.name ? (
            <AppText muted size={14}>
              Saved
            </AppText>
          ) : null}
        </View>
      </View>

      <TimeZoneSettings
        timeZone={profile.timeZone}
        onChoose={(timeZone) => update.mutate({ timeZone })}
      />

      <View style={styles.section}>
        <SectionHeader title="Rest days" />
        <ChoiceChips
          label="Rest days per week"
          choices={REST_DAY_CHOICES}
          selected={profile.restDaysPerWeek}
          onSelect={(restDaysPerWeek) => update.mutate({ restDaysPerWeek })}
        />
        <AppText muted size={14}>
          A missed day uses a rest day instead of breaking your streak. They reset every Monday.
        </AppText>
      </View>
    </>
  );
}

type TimeZoneProps = { timeZone: string; onChoose: (timeZone: string) => void };

function TimeZoneSettings({ timeZone, onChoose }: TimeZoneProps) {
  const palette = useTheme();
  const [isChanging, setIsChanging] = useState(false);
  const [query, setQuery] = useState('');
  const [zones] = useState(knownTimeZones);
  const onDevice = deviceTimeZone();
  const choose = (zone: string) => {
    onChoose(zone);
    setIsChanging(false);
    setQuery('');
  };

  return (
    <View style={styles.section}>
      <SectionHeader title="Time zone" />
      <AppText>{timeZoneLabel(timeZone)}</AppText>
      <AppText muted size={14}>
        Your days, streak and reminders follow this time zone. Changing it only affects days from
        now on.
      </AppText>
      {onDevice !== timeZone ? (
        <PressButton
          label={`Use ${timeZoneLabel(onDevice)}`}
          variant="ghost"
          onPress={() => choose(onDevice)}
        />
      ) : null}
      {isChanging ? (
        <>
          <TextField
            label="Find a city"
            value={query}
            onChangeText={setQuery}
            placeholder="e.g. Lisbon"
            autoFocus
            autoCorrect={false}
          />
          {searchTimeZones(query, zones).map((zone) => (
            <Pressable
              key={zone}
              accessibilityRole="button"
              accessibilityLabel={timeZoneLabel(zone)}
              onPress={() => choose(zone)}
              style={[styles.zone, { borderColor: palette.line }]}
            >
              <AppText>{timeZoneLabel(zone)}</AppText>
            </Pressable>
          ))}
        </>
      ) : (
        <PressButton label="Change time zone" variant="ghost" onPress={() => setIsChanging(true)} />
      )}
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
  saveRow: { gap: 8 },
  zone: { paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth },
});
