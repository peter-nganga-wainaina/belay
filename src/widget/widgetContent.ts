// What the home-screen widget shows, worked out with Today's own rules so the two always agree.

import { type AuthService } from '@/auth/AuthService';
import { type Goal, type GoalsRepository } from '@/goals/Goal';
import { nextGoalSteps } from '@/goals/goalViews';
import { type Habit, type HabitLog, type HabitsRepository } from '@/habits/Habit';
import { habitsForDay, timeLabel, weeklyHabitsForDay } from '@/habits/todayHabits';
import { type ProfileRepository } from '@/profile/Profile';
import { type StreakService } from '@/streaks/Streak';
import { type Task, type TasksRepository } from '@/tasks/Task';
import { dueLabel, tasksForToday } from '@/tasks/todayTasks';
import { daysBetween, localDate, startOfLocalDay, weekStart } from '@/time/localDate';

import { type WidgetPreferences, type WidgetPreferencesStore } from './widgetPreferences';

export type WidgetItem = {
  key: string;
  title: string;
  /** "Habit · 18:00", "Due today", the goal's name... */
  note: string | null;
  /** Due today or overdue: the note stands out. */
  isUrgent: boolean;
};

export type WidgetContent =
  | { status: 'signedOut' }
  /** Nothing could be loaded yet, such as when it's added while the phone is offline. */
  | { status: 'unavailable' }
  | {
      status: 'ready';
      /** What's left today, in Today's order: habits, then to-dos, then goal steps. */
      items: WidgetItem[];
      /** Things in the chosen lists already finished today. */
      doneCount: number;
      /** Null when the streak couldn't be loaded. */
      streak: number | null;
    };

export type WidgetDay = {
  preferences: WidgetPreferences;
  timeZone: string;
  tasks: readonly Task[];
  habits: readonly Habit[];
  /** Habit logs from this week's Monday on, for weekly habits. */
  logs: readonly HabitLog[];
  goals: readonly Goal[];
  streak: number | null;
};

/** The widget's list for the day `now` falls on in the user's time zone. */
export function widgetContent(day: WidgetDay, now: Date): WidgetContent {
  const { preferences, timeZone } = day;
  const today = localDate(now, timeZone);
  const items: WidgetItem[] = [];
  let doneCount = 0;

  if (preferences.habits) {
    const daily = habitsForDay(day.habits, day.logs, today);
    const weekly = weeklyHabitsForDay(day.habits, day.logs, today);
    doneCount += daily.doneCount + weekly.filter((habit) => habit.isDone).length;
    for (const habit of daily.habits) {
      if (habit.isDone) continue;
      items.push({
        key: `habit-${habit.id}`,
        title: habit.title,
        note: `Habit · ${timeLabel(habit.remindAt)}`,
        isUrgent: false,
      });
    }
    for (const habit of weekly) {
      if (habit.isDone) continue;
      items.push({
        key: `habit-${habit.id}`,
        title: habit.title,
        note: `${habit.doneThisWeek} of ${habit.timesPerWeek} this week`,
        isUrgent: false,
      });
    }
  }

  if (preferences.tasks) {
    const todo = tasksForToday(day.tasks, now, timeZone);
    doneCount += todo.done.length;
    for (const task of todo.open) {
      items.push({
        key: `task-${task.id}`,
        title: task.title,
        note: dueLabel(task.dueDate, today),
        isUrgent: task.dueDate !== null && daysBetween(today, task.dueDate) <= 0,
      });
    }
  }

  if (preferences.goalSteps) {
    doneCount += day.goals
      .flatMap((goal) => goal.steps)
      .filter((step) => step.doneAt !== null && localDate(step.doneAt, timeZone) === today).length;
    for (const step of nextGoalSteps(day.goals)) {
      items.push({
        key: `step-${step.stepId}`,
        title: step.title,
        note: step.goalTitle,
        isUrgent: false,
      });
    }
  }

  return { status: 'ready', items, doneCount, streak: day.streak };
}

/** Everything the widget reads, in the app or in its background task. */
export type WidgetSources = {
  auth: AuthService;
  profile: ProfileRepository;
  tasks: TasksRepository;
  habits: HabitsRepository;
  goals: GoalsRepository;
  streaks: StreakService;
  widgetPreferences: WidgetPreferencesStore;
};

/**
 * Loads what the widget shows now. Reads only the lists that are switched on. Fails when the
 * day can't be loaded (offline, say); a streak that can't be loaded is left out instead.
 */
export async function loadWidgetContent(
  sources: WidgetSources,
  now: Date = new Date(),
): Promise<WidgetContent> {
  if (!(await sources.auth.getSession())) return { status: 'signedOut' };
  const [preferences, profile] = await Promise.all([
    sources.widgetPreferences.load(),
    sources.profile.getMine(),
  ]);
  const { timeZone } = profile;
  const today = localDate(now, timeZone);
  const [tasks, habits, logs, goals, streak] = await Promise.all([
    preferences.tasks ? sources.tasks.listOpenOrDoneSince(startOfLocalDay(now, timeZone)) : [],
    preferences.habits ? sources.habits.listActive() : [],
    preferences.habits ? sources.habits.listLogsSince(weekStart(today)) : [],
    preferences.goalSteps ? sources.goals.listMine() : [],
    sources.streaks.refresh().then(
      (result) => result.streak,
      () => null,
    ),
  ]);
  return widgetContent({ preferences, timeZone, tasks, habits, logs, goals, streak }, now);
}
