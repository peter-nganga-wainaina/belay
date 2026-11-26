import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator } from 'react-native';

import { AppText } from '@/components/AppText';
import { DueDatePicker } from '@/components/DueDatePicker';
import { FormError } from '@/components/FormScreen';
import { PressButton } from '@/components/PressButton';
import { Screen } from '@/components/Screen';
import { TextField } from '@/components/TextField';
import { ToggleRow } from '@/components/ToggleRow';
import { useProfile } from '@/profile/useProfile';
import { type LocalDate, type Task } from '@/tasks/Task';
import { useDeleteTask, useTodayTasks, useUpdateTask } from '@/tasks/useTasks';
import { localDate } from '@/time/localDate';
import { useTheme } from '@/theme/useTheme';

const TITLE = 'Edit to-do';

/** Change a to-do's title, due date or sharing, or delete it. Opened from its row on Today. */
export default function EditTaskSheet() {
  const palette = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const profile = useProfile();
  const timeZone = profile.data?.timeZone;
  const tasks = useTodayTasks(timeZone);

  if (profile.isError || tasks.isError) {
    return (
      <Screen title={TITLE}>
        <FormError message="Couldn't load your to-do. Check your connection and try again." />
      </Screen>
    );
  }
  if (!timeZone || !tasks.data) {
    return (
      <Screen title={TITLE}>
        <ActivityIndicator accessibilityLabel="Loading" color={palette.accent} />
      </Screen>
    );
  }

  const task = tasks.data.find((candidate) => candidate.id === id);
  if (!task) {
    return (
      <Screen title={TITLE}>
        <AppText muted>This to-do isn&apos;t here any more.</AppText>
      </Screen>
    );
  }
  return <EditTaskForm task={task} today={localDate(new Date(), timeZone)} />;
}

// A separate component so the fields start from the task once it has loaded.
function EditTaskForm({ task, today }: { task: Task; today: LocalDate }) {
  const update = useUpdateTask();
  const remove = useDeleteTask();
  const [title, setTitle] = useState(task.title);
  const [dueDate, setDueDate] = useState(task.dueDate);
  const [shared, setShared] = useState(task.shared);
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const isBusy = update.isPending || remove.isPending;

  return (
    <Screen title={TITLE}>
      <TextField label="What is it?" value={title} onChangeText={setTitle} returnKeyType="done" />
      <DueDatePicker today={today} selected={dueDate} onSelect={setDueDate} />
      <ToggleRow label="Share with your partner" value={shared} onChange={setShared} />
      {update.isError || remove.isError ? (
        <FormError message="That didn't save. Check your connection and try again." />
      ) : null}
      <PressButton
        label="Save changes"
        disabled={isBusy || title.trim().length === 0}
        onPress={() =>
          update.mutate(
            { taskId: task.id, changes: { title: title.trim(), dueDate, shared } },
            { onSuccess: close },
          )
        }
      />
      <PressButton
        label="Delete to-do"
        variant="ghost"
        disabled={isBusy}
        onPress={() => remove.mutate(task.id, { onSuccess: close })}
      />
    </Screen>
  );
}
