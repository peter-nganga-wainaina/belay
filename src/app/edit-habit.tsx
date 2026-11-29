import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator } from 'react-native';

import { AppText } from '@/components/AppText';
import { FormError } from '@/components/FormScreen';
import {
  type HabitFieldValues,
  HabitFields,
  isReminderConfirmed,
  minutesFrom,
} from '@/components/HabitFields';
import { PressButton } from '@/components/PressButton';
import { Screen } from '@/components/Screen';
import { TextField } from '@/components/TextField';
import { ToggleRow } from '@/components/ToggleRow';
import { type Habit } from '@/habits/Habit';
import { lengthChoiceFor, timesPerWeekLabel } from '@/habits/habitChoices';
import { useArchiveHabit, useHabitsForDay, useUpdateHabit } from '@/habits/useHabits';
import { useReminderQuietHours } from '@/notifications/useNotificationSettings';
import { useProfile } from '@/profile/useProfile';
import { localDate } from '@/time/localDate';
import { useTheme } from '@/theme/useTheme';

const TITLE = 'Edit habit';

/** Change a habit, or delete it (archive it, keeping its past days). Opened from Today. */
export default function EditHabitSheet() {
  const palette = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const profile = useProfile();
  const timeZone = profile.data?.timeZone;
  const habits = useHabitsForDay(timeZone ? localDate(new Date(), timeZone) : undefined);

  if (profile.isError || habits.isError) {
    return (
      <Screen title={TITLE}>
        <FormError message="Couldn't load your habit. Check your connection and try again." />
      </Screen>
    );
  }
  if (!habits.data) {
    return (
      <Screen title={TITLE}>
        <ActivityIndicator accessibilityLabel="Loading" color={palette.accent} />
      </Screen>
    );
  }

  const habit = habits.data.habits.find((candidate) => candidate.id === id);
  if (!habit) {
    return (
      <Screen title={TITLE}>
        <AppText muted>This habit isn&apos;t here any more.</AppText>
      </Screen>
    );
  }
  return <EditHabitForm habit={habit} />;
}

// A separate component so the fields start from the habit once it has loaded.
function EditHabitForm({ habit }: { habit: Habit }) {
  const update = useUpdateHabit();
  const archive = useArchiveHabit();
  const quietHours = useReminderQuietHours();
  const [title, setTitle] = useState(habit.title);
  const [fields, setFields] = useState<HabitFieldValues>(() => {
    const { choice, otherMinutes } = lengthChoiceFor(habit.minutes);
    return {
      remindAt: habit.remindAt,
      lengthChoice: choice,
      otherMinutes,
      remindInQuietHours: false,
    };
  });
  const [shared, setShared] = useState(habit.shared);
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const isBusy = update.isPending || archive.isPending;
  const changes = {
    title: title.trim(),
    remindAt: fields.remindAt,
    minutes: minutesFrom(fields),
    shared,
  };

  return (
    <Screen title={TITLE}>
      <TextField label="What is it?" value={title} onChangeText={setTitle} returnKeyType="done" />
      {/* How often is fixed once added: changing it would rewrite past streak days. */}
      <AppText muted size={13}>
        {habit.timesPerWeek === null
          ? 'Repeats every day.'
          : `Repeats ${timesPerWeekLabel(habit.timesPerWeek)}.`}{' '}
        To change how often, delete it and add it again.
      </AppText>
      <HabitFields values={fields} onChange={setFields} quietHours={quietHours} />
      <ToggleRow label="Share with your partner" value={shared} onChange={setShared} />
      {update.isError || archive.isError ? (
        <FormError message="That didn't save. Check your connection and try again." />
      ) : null}
      <PressButton
        label="Save changes"
        disabled={isBusy || changes.title.length === 0 || !isReminderConfirmed(fields, quietHours)}
        onPress={() => update.mutate({ habitId: habit.id, changes }, { onSuccess: close })}
      />
      <PressButton
        label="Delete habit"
        variant="ghost"
        disabled={isBusy}
        onPress={() => archive.mutate(habit.id, { onSuccess: close })}
      />
      <AppText muted size={13}>
        Deleting keeps the days you already did.
      </AppText>
    </Screen>
  );
}
