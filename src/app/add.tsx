import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator } from 'react-native';

import { ChoiceChips } from '@/components/ChoiceChips';
import { FormError } from '@/components/FormScreen';
import { PressButton } from '@/components/PressButton';
import { Screen } from '@/components/Screen';
import { SegmentedControl } from '@/components/SegmentedControl';
import { TextField } from '@/components/TextField';
import { ToggleRow } from '@/components/ToggleRow';
import { type TimeOfDay } from '@/habits/Habit';
import { DEFAULT_REMINDER_TIME, DURATIONS, REMINDER_TIMES } from '@/habits/habitChoices';
import { useAddHabit } from '@/habits/useHabits';
import { useProfile } from '@/profile/useProfile';
import { type LocalDate } from '@/tasks/Task';
import { dueDateOptions } from '@/tasks/todayTasks';
import { useAddTask } from '@/tasks/useTasks';
import { localDate } from '@/time/localDate';
import { useTheme } from '@/theme/useTheme';

type Kind = 'task' | 'habit';

const KINDS: readonly { label: string; value: Kind }[] = [
  { label: 'To do', value: 'task' },
  { label: 'Habit', value: 'habit' },
];

const PLACEHOLDERS: Record<Kind, string> = {
  task: 'e.g. Call the insurance company',
  habit: 'e.g. Read for 20 minutes',
};

export default function AddScreen() {
  const palette = useTheme();
  const profile = useProfile();
  const addTask = useAddTask();
  const addHabit = useAddHabit();
  const [kind, setKind] = useState<Kind>('task');
  const [title, setTitle] = useState('');
  const [dueDate, setDueDate] = useState<LocalDate | null>(null);
  const [remindAt, setRemindAt] = useState<TimeOfDay>(DEFAULT_REMINDER_TIME);
  const [minutes, setMinutes] = useState<number | null>(null);
  // Sharing is on by default, as in the prototype; the partner sees it once they join.
  const [shared, setShared] = useState(true);

  if (profile.isError) {
    return (
      <Screen title="Add something">
        <FormError message="Couldn't load your details. Check your connection and try again." />
        <PressButton label="Try again" variant="ghost" onPress={() => profile.refetch()} />
      </Screen>
    );
  }

  if (!profile.data) {
    return (
      <Screen title="Add something">
        <ActivityIndicator accessibilityLabel="Loading" color={palette.accent} />
      </Screen>
    );
  }

  const mutation = kind === 'task' ? addTask : addHabit;
  // Opened from a link, the sheet has no screen behind it to go back to.
  const close = {
    onSuccess: () => (router.canGoBack() ? router.back() : router.replace('/')),
  };
  const add = () =>
    kind === 'task'
      ? addTask.mutate({ title: title.trim(), dueDate, shared }, close)
      : addHabit.mutate({ title: title.trim(), remindAt, minutes, shared }, close);

  return (
    <Screen title="Add something">
      <SegmentedControl segments={KINDS} selected={kind} onSelect={setKind} />
      <TextField
        label="What is it?"
        value={title}
        onChangeText={setTitle}
        placeholder={PLACEHOLDERS[kind]}
        autoFocus
        returnKeyType="done"
      />
      {kind === 'task' ? (
        <ChoiceChips
          label="Due"
          choices={dueDateOptions(localDate(new Date(), profile.data.timeZone))}
          selected={dueDate}
          onSelect={setDueDate}
        />
      ) : (
        <>
          <ChoiceChips
            label="Remind me at"
            choices={REMINDER_TIMES}
            selected={remindAt}
            onSelect={setRemindAt}
          />
          <ChoiceChips
            label="How long?"
            choices={DURATIONS}
            selected={minutes}
            onSelect={setMinutes}
          />
        </>
      )}
      <ToggleRow label="Share with your partner" value={shared} onChange={setShared} />
      {mutation.isError ? (
        <FormError message="That didn't save. Check your connection and try again." />
      ) : null}
      <PressButton
        label={kind === 'task' ? 'Add to-do' : 'Add habit'}
        onPress={add}
        disabled={mutation.isPending || title.trim().length === 0}
      />
    </Screen>
  );
}
