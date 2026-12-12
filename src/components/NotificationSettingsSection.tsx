import { useState } from 'react';
import { ActivityIndicator, Platform, StyleSheet, View } from 'react-native';

import { type NotificationSettings } from '@/notifications/NotificationSettings';
import {
  useNotificationPermission,
  useNotificationSettings,
  useSendTestReminder,
  useUpdateNotificationSettings,
} from '@/notifications/useNotificationSettings';
import { stepTime, type TimeOfDay } from '@/time/timeOfDay';
import { useTheme } from '@/theme/useTheme';

import { AppText } from './AppText';
import { FormError } from './FormScreen';
import { PressButton } from './PressButton';
import { Stepper } from './Stepper';
import { ToggleRow } from './ToggleRow';

/** The Notifications page of Settings: reminders on or off, the check-in time and quiet hours. */
export function NotificationSettingsSection() {
  const palette = useTheme();
  const settings = useNotificationSettings();
  const permission = useNotificationPermission().data;

  return (
    <View style={styles.section}>
      {permission === 'denied' ? (
        <AppText size={14}>
          Notifications are off for Belay on this phone. Turn them on in your phone&apos;s settings
          to get reminders.
        </AppText>
      ) : null}
      {settings.isError ? (
        <>
          <FormError message="Couldn't load your notification settings. Check your connection and try again." />
          <PressButton label="Try again" variant="ghost" onPress={() => settings.refetch()} />
        </>
      ) : settings.data ? (
        <NotificationSettingsForm saved={settings.data} />
      ) : (
        <ActivityIndicator accessibilityLabel="Loading" color={palette.accent} />
      )}
      {permission && permission !== 'unavailable' ? <TestReminder /> : null}
    </View>
  );
}

// Where to look when a test doesn't come. Android's battery savers and per-category switches are
// the usual reasons; an iPhone has one switch.
const IF_IT_DOESNT_COME =
  Platform.OS === 'android'
    ? 'If it doesn’t come, long-press Belay’s icon and open App info. Set Battery to Unrestricted, and check Notifications › Habit reminders is on.'
    : 'If it doesn’t come, check Belay’s notifications are on in your phone’s Settings.';

/** Sends one reminder a minute from now, so anyone can check this phone shows them. */
function TestReminder() {
  const send = useSendTestReminder();
  return (
    <View style={styles.test}>
      <AppText weight="bold" size={15}>
        Check this phone
      </AppText>
      <AppText muted size={14}>
        Sends a reminder in a minute, the same way habit reminders come.
      </AppText>
      <PressButton
        label="Send a test reminder"
        variant="ghost"
        disabled={send.isPending}
        onPress={() => send.mutate()}
      />
      {send.isError ? <FormError message="Couldn't send the test. Try again." /> : null}
      {send.data === 'sent' ? (
        <AppText size={14} accessibilityLiveRegion="polite">
          On its way: it should arrive in about a minute. Lock your phone or leave Belay to see it
          as a reminder would come. {IF_IT_DOESNT_COME}
        </AppText>
      ) : null}
      {send.data === 'blocked' ? (
        <AppText size={14} accessibilityLiveRegion="polite">
          Notifications are off for Belay on this phone, so the test can&apos;t come. Turn them on
          in your phone&apos;s settings.
        </AppText>
      ) : null}
    </View>
  );
}

type Times = Pick<NotificationSettings, 'checkInAt' | 'quietHours'>;

// A separate component so the times start from the saved settings once they have loaded.
function NotificationSettingsForm({ saved }: { saved: NotificationSettings }) {
  const update = useUpdateNotificationSettings();
  // Times are stepped a tap at a time, so they are saved together with one button.
  const [times, setTimes] = useState<Times>({
    checkInAt: saved.checkInAt,
    quietHours: saved.quietHours,
  });
  const [isSaved, setIsSaved] = useState(false);
  const change = (next: Times) => {
    setTimes(next);
    setIsSaved(false);
  };
  const { checkInAt, quietHours } = times;
  const isChanged =
    checkInAt !== saved.checkInAt ||
    quietHours.start !== saved.quietHours.start ||
    quietHours.end !== saved.quietHours.end;
  const hasLength = quietHours.start !== quietHours.end;

  return (
    <>
      {update.isError ? (
        <FormError message="That didn't save. Check your connection and try again." />
      ) : null}
      <ToggleRow
        label="Habit reminders"
        value={saved.remindersOn}
        onChange={(remindersOn) => update.mutate({ remindersOn })}
      />
      <AppText muted size={14}>
        A reminder at each habit&apos;s time, and an evening check-in while any are still open.
      </AppText>
      {saved.remindersOn ? (
        <TimeStepper
          label="Evening check-in"
          name="Check-in"
          time={checkInAt}
          onChange={(next) => change({ ...times, checkInAt: next })}
        />
      ) : null}
      <View style={styles.quietRow}>
        <TimeStepper
          label="Quiet from"
          name="Quiet from"
          time={quietHours.start}
          onChange={(start) => change({ ...times, quietHours: { ...quietHours, start } })}
        />
        <TimeStepper
          label="Until"
          name="Quiet until"
          time={quietHours.end}
          onChange={(end) => change({ ...times, quietHours: { ...quietHours, end } })}
        />
      </View>
      <AppText muted size={14}>
        Nudges, cheers and your partner&apos;s news don&apos;t buzz your phone in quiet hours.
        They&apos;re still in Together.
      </AppText>
      {hasLength ? null : (
        <AppText size={14}>Quiet hours need to start and end at different times.</AppText>
      )}
      <View style={styles.saveRow}>
        <PressButton
          label="Save times"
          disabled={!isChanged || !hasLength || update.isPending}
          onPress={() => update.mutate(times, { onSuccess: () => setIsSaved(true) })}
        />
        {isSaved && !isChanged ? (
          <AppText muted size={14}>
            Saved
          </AppText>
        ) : null}
      </View>
    </>
  );
}

type TimeStepperProps = {
  label: string;
  /** Names the parts for screen readers, as in "Check-in hour". */
  name: string;
  time: TimeOfDay;
  onChange: (time: TimeOfDay) => void;
};

function TimeStepper({ label, name, time, onChange }: TimeStepperProps) {
  return (
    <Stepper
      label={label}
      separator=":"
      upWord="Later"
      downWord="Earlier"
      parts={[
        {
          name: `${name} hour`,
          text: time.slice(0, 2),
          onStep: (step) => onChange(stepTime(time, 'hour', step)),
        },
        {
          name: `${name} minutes`,
          text: time.slice(3, 5),
          onStep: (step) => onChange(stepTime(time, 'minute', step)),
        },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  test: { gap: 8, marginTop: 12 },
  section: { gap: 10 },
  quietRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-around', gap: 12 },
  saveRow: { gap: 8 },
});
