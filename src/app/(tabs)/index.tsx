import { router } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { CheckRow } from '@/components/CheckRow';
import { FormError } from '@/components/FormScreen';
import { PressButton } from '@/components/PressButton';
import { Screen } from '@/components/Screen';
import { SectionHeader } from '@/components/SectionHeader';
import { useProfile } from '@/profile/useProfile';
import { type Task } from '@/tasks/Task';
import { dueLabel, tasksForToday } from '@/tasks/todayTasks';
import { useSetTaskDone, useTodayTasks } from '@/tasks/useTasks';
import { localDate, longDate } from '@/time/localDate';
import { useTheme } from '@/theme/useTheme';

export default function TodayScreen() {
  const palette = useTheme();
  const profile = useProfile();
  const timeZone = profile.data?.timeZone;
  const tasks = useTodayTasks(timeZone);
  const setDone = useSetTaskDone();

  if (profile.isError || tasks.isError) {
    return (
      <Screen title="Today">
        <FormError message="Couldn't load your day. Check your connection and try again." />
        <PressButton
          label="Try again"
          variant="ghost"
          onPress={() => (profile.isError ? profile.refetch() : tasks.refetch())}
        />
      </Screen>
    );
  }

  if (!profile.data || !tasks.data || !timeZone) {
    return (
      <Screen title="Today">
        <ActivityIndicator accessibilityLabel="Loading" color={palette.accent} />
      </Screen>
    );
  }

  const now = new Date();
  const today = localDate(now, timeZone);
  const { open, done } = tasksForToday(tasks.data, now, timeZone);
  const toggle = (task: Task) => setDone.mutate({ taskId: task.id, isDone: task.doneAt === null });

  return (
    <Screen title="Today" subtitle={`Hi ${profile.data.name} · ${longDate(now, timeZone)}`}>
      {setDone.isError ? (
        <FormError message="That change didn't save. Check your connection and try again." />
      ) : null}
      {open.length + done.length === 0 ? (
        <View>
          <AppText muted style={{ marginBottom: 14 }}>
            Nothing on your list yet. What&apos;s one small thing you could do?
          </AppText>
          <PressButton label="Add your first to-do" onPress={() => router.push('/add')} />
        </View>
      ) : (
        <View>
          <SectionHeader title="To do" note={`${open.length} left`} />
          {[...open, ...done].map((task) => (
            <CheckRow
              key={task.id}
              title={task.title}
              meta={dueLabel(task.dueDate, today)}
              isDone={task.doneAt !== null}
              isPrivate={!task.shared}
              onToggle={() => toggle(task)}
            />
          ))}
        </View>
      )}
    </Screen>
  );
}
