import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator } from 'react-native';

import { ChoiceChips } from '@/components/ChoiceChips';
import { FormError } from '@/components/FormScreen';
import { PressButton } from '@/components/PressButton';
import { Screen } from '@/components/Screen';
import { TextField } from '@/components/TextField';
import { ToggleRow } from '@/components/ToggleRow';
import { useProfile } from '@/profile/useProfile';
import { type LocalDate } from '@/tasks/Task';
import { dueDateOptions } from '@/tasks/todayTasks';
import { useAddTask } from '@/tasks/useTasks';
import { localDate } from '@/time/localDate';
import { useTheme } from '@/theme/useTheme';

export default function AddScreen() {
  const palette = useTheme();
  const profile = useProfile();
  const addTask = useAddTask();
  const [title, setTitle] = useState('');
  const [dueDate, setDueDate] = useState<LocalDate | null>(null);
  // Sharing is on by default, as in the prototype; the partner sees it once they join.
  const [shared, setShared] = useState(true);

  if (!profile.data) {
    return (
      <Screen title="Add something">
        <ActivityIndicator accessibilityLabel="Loading" color={palette.accent} />
      </Screen>
    );
  }

  const today = localDate(new Date(), profile.data.timeZone);
  const add = () =>
    addTask.mutate({ title: title.trim(), dueDate, shared }, { onSuccess: () => router.back() });

  return (
    <Screen title="Add something" subtitle="A to-do. Habits and goals come next.">
      <TextField
        label="What is it?"
        value={title}
        onChangeText={setTitle}
        placeholder="e.g. Call the insurance company"
        autoFocus
        returnKeyType="done"
      />
      <ChoiceChips
        label="Due"
        choices={dueDateOptions(today)}
        selected={dueDate}
        onSelect={setDueDate}
      />
      <ToggleRow label="Share with your partner" value={shared} onChange={setShared} />
      {addTask.isError ? (
        <FormError message="That didn't save. Check your connection and try again." />
      ) : null}
      <PressButton
        label="Add to-do"
        onPress={add}
        disabled={addTask.isPending || title.trim().length === 0}
      />
    </Screen>
  );
}
