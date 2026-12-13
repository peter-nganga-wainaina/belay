import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { campEvent, type CalendarEvent, habitEvent, taskEvent } from '@/calendar/calendarEvents';
import { useAddToCalendar } from '@/calendar/useAddToCalendar';
import { type ScreenPoint, useCelebrate } from '@/celebrations/Celebration';
import { finishesTheDay, finishesTheGoal } from '@/celebrations/milestones';
import { AppUpdateBanner } from '@/components/AppUpdateBanner';
import { CheckRow } from '@/components/CheckRow';
import { EmptyState } from '@/components/EmptyState';
import { FlameStrip } from '@/components/FlameStrip';
import { FormError } from '@/components/FormScreen';
import { PressButton } from '@/components/PressButton';
import { ProgressRing } from '@/components/ProgressRing';
import { Screen } from '@/components/Screen';
import { SectionHeader } from '@/components/SectionHeader';
import { StreakPill } from '@/components/StreakPill';
import { StreakSafeCard } from '@/components/StreakSafeCard';
import { XpPill } from '@/components/XpPill';
import { AllClearCard, UpNextCard } from '@/components/UpNextCard';
import { nextGoalSteps } from '@/goals/goalViews';
import { useCompleteGoalStep, useGoals } from '@/goals/useGoals';
import { habitMeta, habitsForDay, weeklyHabitsForDay, weeklyMeta } from '@/habits/todayHabits';
import { useHabitsForDay, useSetHabitDone } from '@/habits/useHabits';
import { useProfile } from '@/profile/useProfile';
import { useApkUpdate } from '@/release/useApkUpdate';
import { dueLabel, tasksForToday } from '@/tasks/todayTasks';
import { useSafeStreakNote } from '@/streaks/useSafeStreakNote';
import { useStreak } from '@/streaks/useStreak';
import { useSetTaskDone, useTodayTasks } from '@/tasks/useTasks';
import { type LocalDate, localDate, longDate } from '@/time/localDate';
import { pickUpNext, type UpNextItem, upNextQueue } from '@/today/upNext';
import { useTheme } from '@/theme/useTheme';
import { useXpWallet } from '@/xp/useXp';

export default function TodayScreen() {
  const palette = useTheme();
  const profile = useProfile();
  const timeZone = profile.data?.timeZone;
  const today = timeZone ? localDate(new Date(), timeZone) : undefined;
  const tasks = useTodayTasks(timeZone);
  const habits = useHabitsForDay(today);
  const goals = useGoals();
  // Not waited on: Today is usable without the streak, which fills in when it arrives.
  const streak = useStreak();
  const safeNote = useSafeStreakNote(streak.data);
  const wallet = useXpWallet();
  const setTaskDone = useSetTaskDone();
  const setHabitDone = useSetHabitDone();
  const completeStep = useCompleteGoalStep();
  const calendar = useAddToCalendar();
  const celebrate = useCelebrate();
  const appUpdate = useApkUpdate();
  // How many times "Not now" was pressed. Not saved: skipping carries no penalty.
  const [skips, setSkips] = useState(0);
  // The day the streak screen last showed, so unticking and ticking again doesn't repeat it.
  const [dayCelebrated, setDayCelebrated] = useState<LocalDate | null>(null);
  const queries = [profile, tasks, habits, goals];

  if (queries.some((query) => query.isError)) {
    return (
      <Screen title="Today">
        <FormError message="Couldn't load your day. Check your connection and try again." />
        <PressButton
          label="Try again"
          variant="ghost"
          onPress={() => queries.filter((query) => query.isError).forEach((q) => q.refetch())}
        />
      </Screen>
    );
  }

  if (!profile.data || !tasks.data || !habits.data || !goals.data || !timeZone || !today) {
    return (
      <Screen title="Today">
        <ActivityIndicator accessibilityLabel="Loading" color={palette.accent} />
      </Screen>
    );
  }

  const now = new Date();
  const todo = tasksForToday(tasks.data, now, timeZone);
  const everyDay = habitsForDay(habits.data.habits, habits.data.logs, today);
  const thisWeek = weeklyHabitsForDay(habits.data.habits, habits.data.logs, today);
  const goalSteps = nextGoalSteps(goals.data);
  const upNext = pickUpNext(
    upNextQueue({
      habits: everyDay.habits,
      weeklyHabits: thisWeek,
      goals: goals.data,
      tasks: todo.open,
      today,
    }),
    skips,
  );
  /** Ticks or unticks a habit today; the last daily one opens the streak screen. */
  const setHabit = (habitId: string, isDone: boolean, at?: ScreenPoint) => {
    if (!isDone) {
      setHabitDone.mutate({ habitId, day: today, isDone });
      return;
    }
    celebrate(at);
    const isDaysLast = finishesTheDay(everyDay.habits, habitId) && dayCelebrated !== today;
    setHabitDone.mutate(
      { habitId, day: today, isDone },
      {
        onSuccess: () => {
          if (!isDaysLast) return;
          setDayCelebrated(today);
          router.push('/day-done');
        },
      },
    );
  };
  /** Finishes a camp; the last one on its goal opens the summit screen. */
  const finishStep = (stepId: string, at?: ScreenPoint) => {
    celebrate(at);
    const goal = goals.data.find((candidate) => candidate.steps.some((step) => step.id === stepId));
    const isSummit = goal !== undefined && finishesTheGoal(goal, stepId);
    completeStep.mutate(stepId, {
      onSuccess: () => {
        if (isSummit) router.push({ pathname: '/summit', params: { goalId: goal.id } });
      },
    });
  };
  const finish = (item: UpNextItem, at?: ScreenPoint) => {
    if (item.kind === 'habit' || item.kind === 'weeklyHabit') setHabit(item.id, true, at);
    if (item.kind === 'step') finishStep(item.id, at);
    if (item.kind === 'task') {
      celebrate(at);
      setTaskDone.mutate({ taskId: item.id, isDone: true });
    }
  };
  const clock = { now, timeZone };
  const habitById = new Map(habits.data.habits.map((habit) => [habit.id, habit]));
  const stepById = new Map(goalSteps.map((step) => [step.stepId, step]));
  const taskById = new Map(todo.open.map((task) => [task.id, task]));
  const eventFor = (item: UpNextItem): CalendarEvent | undefined => {
    if (item.kind === 'habit' || item.kind === 'weeklyHabit') {
      const habit = habitById.get(item.id);
      return habit && habitEvent(habit, clock);
    }
    if (item.kind === 'step') {
      const step = stepById.get(item.id);
      return step && campEvent(step, { title: step.goalTitle }, clock);
    }
    const task = taskById.get(item.id);
    return task && taskEvent(task, clock);
  };
  // Left out where there's no calendar, so no button shows.
  const openCalendar = (event: CalendarEvent | undefined) =>
    calendar.isAvailable && event ? () => calendar.add(event) : undefined;
  const isEmpty =
    everyDay.habits.length +
      thisWeek.length +
      goalSteps.length +
      todo.open.length +
      todo.done.length ===
    0;

  return (
    <Screen
      title="Today"
      subtitle={`Hi ${profile.data.name} · ${longDate(now, timeZone)}`}
      trailing={
        streak.data || wallet.data ? (
          <View style={styles.pills}>
            {wallet.data ? (
              <XpPill balance={wallet.data.balance} onPress={() => router.push('/streak')} />
            ) : null}
            {streak.data ? (
              <StreakPill streak={streak.data.streak} onPress={() => router.push('/streak')} />
            ) : null}
          </View>
        ) : null
      }
    >
      {setTaskDone.isError || setHabitDone.isError || completeStep.isError ? (
        <FormError message="That change didn't save. Check your connection and try again." />
      ) : null}
      {calendar.didFail ? <FormError message="Couldn't open your calendar. Try again." /> : null}
      {appUpdate.update ? (
        <AppUpdateBanner
          update={appUpdate.update}
          onUpdate={appUpdate.install}
          onLater={appUpdate.later}
        />
      ) : null}

      {safeNote.note ? (
        <StreakSafeCard message={safeNote.note.message} onDismiss={safeNote.acknowledge} />
      ) : null}

      {isEmpty ? (
        <EmptyState
          icon="plus"
          title="Your day is open"
          message="Nothing on your list yet. What's one small thing you could do?"
          action={{ label: 'Add your first to-do', onPress: () => router.push('/add') }}
        />
      ) : null}

      {/* The ring stays even if the streak couldn't load; the strip then waits for it. */}
      {streak.data || everyDay.habits.length > 0 ? (
        <FlameStrip days={streak.data?.days ?? []}>
          {everyDay.habits.length > 0 ? (
            <ProgressRing done={everyDay.doneCount} total={everyDay.habits.length} />
          ) : null}
        </FlameStrip>
      ) : null}

      {upNext ? (
        <UpNextCard
          item={upNext.item}
          laterCount={upNext.laterCount}
          isBusy={setHabitDone.isPending || completeStep.isPending || setTaskDone.isPending}
          onDone={(at) => finish(upNext.item, at)}
          onNotNow={() => setSkips((count) => count + 1)}
          onCalendar={openCalendar(eventFor(upNext.item))}
        />
      ) : null}
      {!upNext && !isEmpty ? <AllClearCard /> : null}

      {everyDay.habits.length > 0 ? (
        <View>
          <SectionHeader
            title="Every day"
            note={`${everyDay.doneCount} of ${everyDay.habits.length} done`}
          />
          {everyDay.habits.map((habit) => (
            <CheckRow
              key={habit.id}
              title={habit.title}
              meta={habitMeta(habit)}
              isDone={habit.isDone}
              isPrivate={!habit.shared}
              onToggle={(at) => setHabit(habit.id, !habit.isDone, at)}
              onOpen={() => router.push({ pathname: '/edit-habit', params: { id: habit.id } })}
              onCalendar={openCalendar(habitEvent(habit, clock))}
            />
          ))}
        </View>
      ) : null}

      {thisWeek.length > 0 ? (
        <View>
          {/* Weekly habits never touch the day streak, so they sit apart from Every day. */}
          <SectionHeader title="This week" note="not part of the streak" />
          {thisWeek.map((habit) => (
            <CheckRow
              key={habit.id}
              title={habit.title}
              meta={weeklyMeta(habit)}
              isDone={habit.isDone}
              isPrivate={!habit.shared}
              onToggle={(at) => setHabit(habit.id, !habit.isDone, at)}
              onOpen={() => router.push({ pathname: '/edit-habit', params: { id: habit.id } })}
              onCalendar={openCalendar(habitEvent(habit, clock))}
            />
          ))}
        </View>
      ) : null}

      {goalSteps.length > 0 ? (
        <View>
          <SectionHeader title="Next goal steps" note="one per goal" />
          {goalSteps.map((step) => (
            <CheckRow
              key={step.stepId}
              title={step.title}
              meta={step.goalTitle}
              isDone={false}
              isPrivate={!step.shared}
              onToggle={(at) => finishStep(step.stepId, at)}
              onCalendar={openCalendar(campEvent(step, { title: step.goalTitle }, clock))}
            />
          ))}
        </View>
      ) : null}

      {todo.open.length + todo.done.length > 0 ? (
        <View>
          <SectionHeader title="To do" note={`${todo.open.length} left`} />
          {[...todo.open, ...todo.done].map((task) => (
            <CheckRow
              key={task.id}
              title={task.title}
              meta={dueLabel(task.dueDate, today)}
              isDone={task.doneAt !== null}
              isPrivate={!task.shared}
              onToggle={(at) => {
                if (task.doneAt === null) celebrate(at);
                setTaskDone.mutate({ taskId: task.id, isDone: task.doneAt === null });
              }}
              onOpen={() => router.push({ pathname: '/edit-task', params: { id: task.id } })}
              onCalendar={openCalendar(taskEvent(task, clock))}
            />
          ))}
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  pills: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
