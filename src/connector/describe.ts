// How the tools describe the user's things to Claude, the same whichever tool is asked.

import { currentCampIndex } from '@/goals/camps';
import { type Goal } from '@/goals/Goal';
import { type Habit } from '@/habits/Habit';
import { timesPerWeekLabel } from '@/habits/habitChoices';
import { timeLabel } from '@/habits/todayHabits';
import { localDate } from '@/time/localDate';

export function describeGoal(goal: Goal, timeZone: string) {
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

export function describeHabit(habit: Habit) {
  return {
    id: habit.id,
    title: habit.title,
    repeats: habit.timesPerWeek === null ? 'every day' : timesPerWeekLabel(habit.timesPerWeek),
    remindAt: timeLabel(habit.remindAt),
    minutes: habit.minutes,
    shared: habit.shared,
  };
}
