import { z } from 'zod';

import { nextGoalSteps } from '@/goals/goalViews';
import { habitMeta, habitsForDay, weeklyHabitsForDay } from '@/habits/todayHabits';
import { dueLabel, tasksForToday } from '@/tasks/todayTasks';
import { localDate, startOfLocalDay, weekStart } from '@/time/localDate';

import { defineTool } from './ConnectorTool';

export const todayTool = defineTool({
  name: 'get_today',
  title: "See what's left today",
  description:
    "The user's own day in Belay: habits, goal steps and to-dos still left, what is already " +
    'done today, and their streak. The day is in their own time zone. Use it for questions ' +
    'like "what\'s left today?" and to find the id of something to tick off.',
  input: z.object({}),
  changes: false,
  async run(_input, sources, now) {
    const { timeZone } = await sources.profile.getMine();
    const date = localDate(now, timeZone);
    const [habits, logs, goals, tasks, { streak }] = await Promise.all([
      sources.habits.listActive(),
      sources.habits.listLogsSince(weekStart(date)),
      sources.goals.listMine(),
      sources.tasks.listOpenOrDoneSince(startOfLocalDay(now, timeZone)),
      sources.streaks.refresh(),
    ]);
    const daily = habitsForDay(habits, logs, date).habits;
    const weekly = weeklyHabitsForDay(habits, logs, date);
    const todo = tasksForToday(tasks, now, timeZone);
    return {
      date,
      weekday: weekdayName(now, timeZone),
      timeZone,
      streak,
      left: {
        dailyHabits: daily
          .filter((habit) => !habit.isDone)
          .map((habit) => ({
            id: habit.id,
            title: habit.title,
            when: habitMeta(habit),
            shared: habit.shared,
          })),
        weeklyHabits: weekly
          .filter((habit) => !habit.isDone)
          .map((habit) => ({
            id: habit.id,
            title: habit.title,
            when: habitMeta(habit),
            doneThisWeek: habit.doneThisWeek,
            timesPerWeek: habit.timesPerWeek,
            shared: habit.shared,
          })),
        goalSteps: nextGoalSteps(goals).map((step) => ({
          id: step.stepId,
          title: step.title,
          goal: step.goalTitle,
          goalId: step.goalId,
          shared: step.shared,
        })),
        todos: todo.open.map((task) => ({
          id: task.id,
          title: task.title,
          dueDate: task.dueDate,
          due: dueLabel(task.dueDate, date),
          shared: task.shared,
        })),
      },
      done: {
        habits: [...daily, ...weekly]
          .filter((habit) => habit.isDone)
          .map(({ id, title }) => ({ id, title })),
        goalSteps: goals.flatMap((goal) =>
          goal.steps
            .filter((step) => step.doneAt !== null && localDate(step.doneAt, timeZone) === date)
            .map((step) => ({ title: step.title, goal: goal.title })),
        ),
        todos: todo.done.map(({ id, title }) => ({ id, title })),
      },
    };
  },
});

function weekdayName(now: Date, timeZone: string): string {
  return new Intl.DateTimeFormat('en-US', { weekday: 'long', timeZone }).format(now);
}
