// Today's "Up next" card: one thing at a time. Order: open daily habits by reminder time,
// then open weekly habits, then the current step of each goal, then open to-dos.

import { currentCampIndex } from '@/goals/camps';
import { type Goal } from '@/goals/Goal';
import { habitMeta, type HabitForDay, type WeeklyHabitForDay } from '@/habits/todayHabits';
import { type Task } from '@/tasks/Task';
import { dueLabel } from '@/tasks/todayTasks';
import { type LocalDate } from '@/time/localDate';

export type UpNextKind = 'habit' | 'weeklyHabit' | 'step' | 'task';

/** `id` is what completing the item needs: the habit (daily or weekly), the step or the task. */
export type UpNextItem = { kind: UpNextKind; id: string; title: string; meta: string };

export const UP_NEXT_KIND_LABELS: Record<UpNextKind, string> = {
  habit: 'Daily habit',
  weeklyHabit: 'Weekly habit',
  step: 'Goal step',
  task: 'To do',
};

type Sources = {
  /** Already in reminder-time order, as on the Every day list. */
  habits: readonly HabitForDay[];
  /** Already in This week order. */
  weeklyHabits: readonly WeeklyHabitForDay[];
  goals: readonly Goal[];
  /** Already in To do order. */
  tasks: readonly Task[];
  today: LocalDate;
};

export function upNextQueue({ habits, weeklyHabits, goals, tasks, today }: Sources): UpNextItem[] {
  const openHabits = habits
    .filter((habit) => !habit.isDone)
    .map((habit) => ({
      kind: 'habit' as const,
      id: habit.id,
      title: habit.title,
      meta: `Every day · ${habitMeta(habit)}`,
    }));
  // Daily habits come first: they are the ones that keep the streak going.
  const openWeeklyHabits = weeklyHabits
    .filter((habit) => !habit.isDone)
    .map((habit) => ({
      kind: 'weeklyHabit' as const,
      id: habit.id,
      title: habit.title,
      meta: `${habit.doneThisWeek} of ${habit.timesPerWeek} this week · ${habitMeta(habit)}`,
    }));
  const currentSteps = goals.flatMap((goal) => {
    const index = currentCampIndex(goal.steps);
    const step = goal.steps[index];
    if (!step) return [];
    return [
      {
        kind: 'step' as const,
        id: step.id,
        title: step.title,
        meta: `Step ${index + 1} of ${goal.steps.length} · ${goal.title}`,
      },
    ];
  });
  const openTasks = tasks
    .filter((task) => task.doneAt === null)
    .map((task) => ({
      kind: 'task' as const,
      id: task.id,
      title: task.title,
      meta: dueLabel(task.dueDate, today) ?? 'No due date',
    }));
  return [...openHabits, ...openWeeklyHabits, ...currentSteps, ...openTasks];
}

/**
 * The item to show after `skips` presses of "Not now", wrapping round, and how many others
 * wait behind it. Null when the queue is empty.
 */
export function pickUpNext(queue: readonly UpNextItem[], skips: number) {
  if (queue.length === 0) return null;
  return { item: queue[skips % queue.length]!, laterCount: queue.length - 1 };
}
