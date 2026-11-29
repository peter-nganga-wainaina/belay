import { FakeGoalStore } from '@/goals/FakeGoalsRepository';
import { FakeHabitStore } from '@/habits/FakeHabitsRepository';
import { FakeTaskStore } from '@/tasks/FakeTasksRepository';

import { FakeXpRepository } from '../FakeXpRepository';
import { describeXpContract } from '../testing/xpContract';

const habitStore = new FakeHabitStore();
const taskStore = new FakeTaskStore();
const goalStore = new FakeGoalStore();
let users = 0;

describeXpContract('FakeXpRepository', {
  newUser: async () => {
    const userId = `user-${++users}`;
    const sources = {
      habits: habitStore.repositoryFor(userId, 'UTC'),
      tasks: taskStore.repositoryFor(userId),
      goals: goalStore.repositoryFor(userId),
    };
    return { ...sources, xp: new FakeXpRepository(sources) };
  },
});
