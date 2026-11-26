import { FakeHabitStore } from '../FakeHabitsRepository';
import { describeHabitsContract } from '../testing/habitsContract';

const store = new FakeHabitStore();
let nextUser = 1;

describeHabitsContract('FakeHabitsRepository', {
  newUser: async () => store.repositoryFor(`user-${nextUser++}`, 'UTC'),
});
