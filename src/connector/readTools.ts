import { z } from 'zod';

import { currentCampIndex } from '@/goals/camps';
import { type Goal } from '@/goals/Goal';
import { timesPerWeekLabel } from '@/habits/habitChoices';
import { habitMeta, timeLabel } from '@/habits/todayHabits';
import { type Task } from '@/tasks/Task';
import { dueLabel, tasksForToday } from '@/tasks/todayTasks';
import { addDays, instantAt, localDate, type LocalDate, weekStart } from '@/time/localDate';
import { activitySentence } from '@/together/activityText';
import { partnerDayView } from '@/together/partnerDayView';

import { defineTool } from './ConnectorTool';

export const goalsTool = defineTool({
  name: 'list_goals',
  title: 'See goals and their steps',
  description:
    "All of the user's own goals, private ones included, with every step in order. Steps are " +
    'done in order: only the one marked isNext can be completed.',
  input: z.object({}),
  changes: false,
  async run(_input, sources) {
    const { timeZone } = await sources.profile.getMine();
    const goals = await sources.goals.listMine();
    return { goals: goals.map((goal) => describeGoal(goal, timeZone)) };
  },
});

export const habitsTool = defineTool({
  name: 'list_habits',
  title: 'See habits and the streak',
  description:
    "The user's own habits, the days each was done this week (Monday to Sunday), their streak " +
    'and how each of the last seven days counted towards it.',
  input: z.object({}),
  changes: false,
  async run(_input, sources, now) {
    const { timeZone } = await sources.profile.getMine();
    const [habits, logs, streak] = await Promise.all([
      sources.habits.listActive(),
      sources.habits.listLogsSince(weekStart(localDate(now, timeZone))),
      sources.streaks.refresh(),
    ]);
    return {
      habits: habits.map((habit) => ({
        id: habit.id,
        title: habit.title,
        repeats: habit.timesPerWeek === null ? 'every day' : timesPerWeekLabel(habit.timesPerWeek),
        remindAt: timeLabel(habit.remindAt),
        minutes: habit.minutes,
        shared: habit.shared,
        doneOnThisWeek: logs
          .filter((log) => log.habitId === habit.id)
          .map((log) => log.day)
          .sort(),
      })),
      streak: streak.streak,
      restDaysLeft: streak.restDaysLeft,
      lastSevenDays: streak.days,
    };
  },
});

export const todosTool = defineTool({
  name: 'list_todos',
  title: 'See to-dos',
  description:
    "The user's own open to-dos, soonest due first, and those ticked off in the last few days " +
    '(today counts as one day).',
  input: z.object({ doneInLastDays: z.number().int().min(1).max(365).default(7) }),
  changes: false,
  async run({ doneInLastDays }, sources, now) {
    const { timeZone } = await sources.profile.getMine();
    const today = localDate(now, timeZone);
    const since = instantAt(addDays(today, 1 - doneInLastDays), '00:00', timeZone);
    const tasks = await sources.tasks.listOpenOrDoneSince(since);
    return {
      open: tasksForToday(tasks, now, timeZone).open.map((task) => describeTodo(task, today)),
      done: tasks
        .filter((task) => task.doneAt !== null)
        .map((task) => ({
          id: task.id,
          title: task.title,
          doneOn: localDate(task.doneAt!, timeZone),
          shared: task.shared,
        })),
    };
  },
});

export const partnerTool = defineTool({
  name: 'get_partner',
  title: 'See what the partner shares',
  description:
    "The partner's day in their own time zone, their streak, goals and both partners' recent " +
    'activity. Only what the partner shares is here: counts include private things, so never ' +
    'guess at what those are.',
  input: z.object({}),
  changes: false,
  async run(_input, sources, now) {
    const [{ timeZone }, day] = await Promise.all([
      sources.profile.getMine(),
      sources.partnerDay.load(now),
    ]);
    if (!day) return { partner: null };
    const [summary, goals, activity] = await Promise.all([
      sources.together.getSummary(),
      sources.goals.listPartnerGoals(),
      sources.together.listActivity(),
    ]);
    const view = partnerDayView(day, now, timeZone);
    return {
      partner: {
        name: day.name,
        timeZone: day.timeZone,
        date: view.today,
        streak: summary.partner?.streak ?? null,
        xp: summary.partner?.xp ?? null,
        dailyHabitsDone: summary.partner?.habitsDone ?? null,
        dailyHabitsTotal: summary.partner?.habitsTotal ?? null,
        sharedHabitsToday: [...view.everyDay.habits, ...view.thisWeek].map((habit) => ({
          title: habit.title,
          when: habitMeta(habit),
          isDone: habit.isDone,
        })),
        todosLeft: view.todo.open.map((task) => ({
          title: task.title,
          due: dueLabel(task.dueDate, view.today),
        })),
        todosDoneToday: view.todo.done.map((task) => ({ title: task.title })),
        sharedGoals: goals.goals.map((goal) => describeGoal(goal, day.timeZone)),
        privateGoalCount: goals.privateCount,
      },
      recentActivity: activity.map((entry) => {
        const { who, what } = activitySentence(entry, day.name);
        return { what: `${who} ${what}`, at: entry.at.toISOString() };
      }),
    };
  },
});

function describeGoal(goal: Goal, timeZone: string) {
  const next = currentCampIndex(goal.steps);
  return {
    id: goal.id,
    title: goal.title,
    shared: goal.shared,
    isFinished: goal.completedAt !== null,
    steps: goal.steps.map((step, index) => ({
      id: step.id,
      title: step.title,
      doneOn: step.doneAt && localDate(step.doneAt, timeZone),
      isNext: index === next,
    })),
  };
}

function describeTodo(task: Task, today: LocalDate) {
  return {
    id: task.id,
    title: task.title,
    dueDate: task.dueDate,
    due: dueLabel(task.dueDate, today),
    shared: task.shared,
  };
}
