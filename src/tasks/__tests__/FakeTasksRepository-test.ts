import { FakeTaskStore } from '../FakeTasksRepository';
import { describeTasksContract } from '../testing/tasksContract';

const store = new FakeTaskStore();
let nextUser = 1;

describeTasksContract('FakeTasksRepository', {
  newUser: async () => store.repositoryFor(`user-${nextUser++}`),
});
