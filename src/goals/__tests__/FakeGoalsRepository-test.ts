import { describeGoalsContract } from '../testing/goalsContract';
import { FakeGoalStore } from '../FakeGoalsRepository';

const store = new FakeGoalStore();
let users = 0;

describeGoalsContract('FakeGoalsRepository', {
  newUser: async () => store.repositoryFor(`user-${++users}`),
});
