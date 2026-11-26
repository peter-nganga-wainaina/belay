import { FakeHabitStore } from '@/habits/FakeHabitsRepository';

import { FakeRestDayStore } from '../FakeStreakService';
import { describeStreakContract } from '../testing/streakContract';

const habitStore = new FakeHabitStore();
const restDays = new FakeRestDayStore();
let users = 0;

describeStreakContract('FakeStreakService', {
  newUser: async () => {
    const user = { id: `user-${++users}`, timeZone: 'UTC', restDaysPerWeek: 1 };
    return {
      habits: habitStore.repositoryFor(user.id, user.timeZone),
      streaks: restDays.serviceFor(habitStore, user),
    };
  },
});
