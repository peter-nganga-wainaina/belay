// What Claude can change with full access: tick, add and edit the user's own things. Nothing here
// deletes. The database checks each change too (gate.check_claude_request), so a tool added here
// works only once it is allowed there.

import { z } from 'zod';

import {
  DEFAULT_REMINDER_TIME,
  MAX_TIMES_PER_WEEK,
  MIN_TIMES_PER_WEEK,
} from '@/habits/habitChoices';
import { type Goal } from '@/goals/Goal';
import { type Task } from '@/tasks/Task';
import { localDate } from '@/time/localDate';

import { type ConnectorSources, defineTool } from './ConnectorTool';
import { describeGoal, describeHabit } from './describe';

const id = (from: string) => z.string().min(1).describe(`An id from ${from}`);
const title = z.string().trim().min(1);
const dueDate = z.iso.date().nullable().describe("YYYY-MM-DD in the user's time zone, or null");
const remindAt = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/)
  .describe("24-hour HH:MM in the user's time zone");
const minutes = z.number().int().min(1).max(1440).nullable().describe('Length, or null for any');
const shared = z.boolean().describe('Whether the partner can see it. Only if the user asks');
const sharedWhenNew = shared.default(false);

export const setHabitDoneTool = defineTool({
  name: 'set_habit_done',
  title: 'Tick or untick a habit',
  description: "Marks one of the user's habits done, or not done, for today.",
  input: z.object({ habitId: id('get_today or list_habits'), done: z.boolean().default(true) }),
  changes: true,
  async run({ habitId, done }, sources, now) {
    const [{ timeZone }, habits] = await Promise.all([
      sources.profile.getMine(),
      sources.habits.listActive(),
    ]);
    // Unticking something that isn't there changes nothing without an error, so check first.
    const habit = habits.find((mine) => mine.id === habitId);
    if (!habit) throw new Error("Nothing was changed: that isn't one of the user's habits.");
    const day = localDate(now, timeZone);
    await sources.habits.setDoneOn(habitId, day, done);
    return { id: habitId, title: habit.title, day, done };
  },
});

export const setTodoDoneTool = defineTool({
  name: 'set_todo_done',
  title: 'Tick or untick a to-do',
  description: "Marks one of the user's to-dos done now, or reopens it.",
  input: z.object({ todoId: id('get_today or list_todos'), done: z.boolean().default(true) }),
  changes: true,
  async run({ todoId, done }, sources) {
    return describeChangedTodo(await sources.tasks.setDone(todoId, done));
  },
});

export const completeGoalStepTool = defineTool({
  name: 'complete_goal_step',
  title: 'Complete the next step of a goal',
  description:
    "Marks a goal's next step done. It can't be undone, so only when the user says they did it. " +
    'Steps are done in order: only the one marked isNext can be completed.',
  input: z.object({ stepId: id('get_today or list_goals') }),
  changes: true,
  async run({ stepId }, sources) {
    await sources.goals.completeStep(stepId);
    return goalWithStep(stepId, sources);
  },
});

export const addTodoTool = defineTool({
  name: 'add_todo',
  title: 'Add a to-do',
  description: 'Adds a to-do for the user. Private unless they ask to share it.',
  input: z.object({ title, dueDate: dueDate.default(null), shared: sharedWhenNew }),
  changes: true,
  async run(task, sources) {
    return describeChangedTodo(await sources.tasks.add(task));
  },
});

export const editTodoTool = defineTool({
  name: 'edit_todo',
  title: 'Edit a to-do',
  description: "Changes a to-do's title, due date or sharing. Leave out what stays the same.",
  input: z.object({
    todoId: id('get_today or list_todos'),
    title: title.optional(),
    dueDate: dueDate.optional(),
    shared: shared.optional(),
  }),
  changes: true,
  async run({ todoId, ...changes }, sources) {
    return describeChangedTodo(await sources.tasks.update(todoId, changes));
  },
});

export const addHabitTool = defineTool({
  name: 'add_habit',
  title: 'Add a habit',
  description:
    'Adds a habit for the user, every day unless timesPerWeek is given. How often it repeats ' +
    "can't be changed later. Private unless they ask to share it.",
  input: z.object({
    title,
    timesPerWeek: z
      .number()
      .int()
      .min(MIN_TIMES_PER_WEEK)
      .max(MAX_TIMES_PER_WEEK)
      .nullable()
      .default(null)
      .describe('Null for every day'),
    remindAt: remindAt.default(DEFAULT_REMINDER_TIME),
    minutes: minutes.default(null),
    shared: sharedWhenNew,
  }),
  changes: true,
  async run(habit, sources) {
    return describeHabit(await sources.habits.add(habit));
  },
});

export const editHabitTool = defineTool({
  name: 'edit_habit',
  title: 'Edit a habit',
  description:
    "Changes a habit's title, reminder time, length or sharing. Leave out what stays the same.",
  input: z.object({
    habitId: id('get_today or list_habits'),
    title: title.optional(),
    remindAt: remindAt.optional(),
    minutes: minutes.optional(),
    shared: shared.optional(),
  }),
  changes: true,
  async run({ habitId, ...changes }, sources) {
    return describeHabit(await sources.habits.update(habitId, changes));
  },
});

export const addGoalTool = defineTool({
  name: 'add_goal',
  title: 'Add a goal',
  description:
    'Adds a goal with its first step; add more with add_goal_step. Private unless the user asks ' +
    'to share it.',
  input: z.object({ title, firstStep: title, shared: sharedWhenNew }),
  changes: true,
  async run(goal, sources) {
    const { timeZone } = await sources.profile.getMine();
    return describeGoal(await sources.goals.create(goal), timeZone);
  },
});

export const editGoalTool = defineTool({
  name: 'edit_goal',
  title: 'Edit a goal',
  description: "Changes a goal's title or sharing. Leave out what stays the same.",
  input: z.object({
    goalId: id('list_goals'),
    title: title.optional(),
    shared: shared.optional(),
  }),
  changes: true,
  async run({ goalId, ...changes }, sources) {
    await sources.goals.update(goalId, changes);
    return goalById(goalId, sources);
  },
});

export const addGoalStepTool = defineTool({
  name: 'add_goal_step',
  title: 'Add a step to a goal',
  description: 'Adds a step at the end of a goal. Use move_goal_step to put it earlier.',
  input: z.object({ goalId: id('list_goals'), title }),
  changes: true,
  async run({ goalId, title: stepTitle }, sources) {
    await sources.goals.addStep(goalId, stepTitle);
    return goalById(goalId, sources);
  },
});

export const editGoalStepTool = defineTool({
  name: 'edit_goal_step',
  title: 'Rename a step',
  description: "Renames a step of one of the user's goals.",
  input: z.object({ stepId: id('list_goals'), title }),
  changes: true,
  async run({ stepId, title: stepTitle }, sources) {
    await sources.goals.renameStep(stepId, stepTitle);
    return goalWithStep(stepId, sources);
  },
});

export const moveGoalStepTool = defineTool({
  name: 'move_goal_step',
  title: 'Move a step',
  description: "Moves a step that isn't done one place earlier or later in its goal.",
  input: z.object({ stepId: id('list_goals'), direction: z.enum(['earlier', 'later']) }),
  changes: true,
  async run({ stepId, direction }, sources) {
    await sources.goals.moveStep(stepId, direction === 'earlier' ? 'lower' : 'higher');
    return goalWithStep(stepId, sources);
  },
});

const goalById = (goalId: string, sources: ConnectorSources) =>
  findGoal(sources, (goal) => goal.id === goalId);

const goalWithStep = (stepId: string, sources: ConnectorSources) =>
  findGoal(sources, (goal) => goal.steps.some((step) => step.id === stepId));

/** The goal as it stands after a change, so Claude can see what comes next. */
async function findGoal({ goals, profile }: ConnectorSources, isIt: (goal: Goal) => boolean) {
  const [{ timeZone }, mine] = await Promise.all([profile.getMine(), goals.listMine()]);
  const goal = mine.find(isIt);
  if (!goal) throw new Error('The change was saved, but the goal could not be loaded again.');
  return describeGoal(goal, timeZone);
}

function describeChangedTodo(task: Task) {
  return {
    id: task.id,
    title: task.title,
    dueDate: task.dueDate,
    shared: task.shared,
    done: task.doneAt !== null,
  };
}
