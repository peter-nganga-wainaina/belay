import { useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { type NotificationSettings } from '@/notifications/NotificationSettings';
import {
  useNotificationPermission,
  useNotificationSettings,
  useUpdateNotificationSettings,
} from '@/notifications/useNotificationSettings';
import { stepTime, type TimeOfDay } from '@/time/timeOfDay';
import { useTheme } from '@/theme/useTheme';

import { AppText } from './AppText';
import { FormError } from './FormScreen';
import { PressButton } from './PressButton';
import { SectionHeader } from './SectionHeader';
import { Stepper } from './Stepper';
import { ToggleRow } from './ToggleRow';

/** Settings' Notifications section: reminders on or off, the check-in time and quiet hours. */
export function NotificationSettingsSection() {
  const palette = useTheme();
  const settings = useNotificationSettings();
  const permission = useNotificationPermission().data;

  return (
    <View style={styles.section}>
      <SectionHeader title="Notifications" />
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
  section: { gap: 10 },
  quietRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-around', gap: 12 },
  saveRow: { gap: 8 },
});
