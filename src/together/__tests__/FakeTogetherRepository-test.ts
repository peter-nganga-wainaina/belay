import { FakePartnershipStore } from '@/partnership/FakePartnershipRepository';

import { FakeTogetherStore } from '../FakeTogetherRepository';
import { describeTogetherContract } from '../testing/togetherContract';

let users = 0;

function setUp() {
  const partnerships = new FakePartnershipStore();
  const names = new Map<string, string>();
  const store = new FakeTogetherStore({
    partnerOf: (id) => partnerships.partnerOf(id),
    cardFor: async (id) => ({
      name: names.get(id) ?? '',
      streak: 0,
      habitsDone: 0,
      habitsTotal: 0,
    }),
  });
  const newUser = (name: string) => {
    const id = `user-${++users}`;
    names.set(id, name);
    partnerships.repositoryFor({ id, name });
    return id;
  };
  return { partnerships, store, newUser };
}

describeTogetherContract('FakeTogetherRepository', {
  newUser: async (name) => {
    const { store, newUser } = setUp();
    return store.repositoryFor(newUser(name));
  },
  newPartners: async () => {
    const { partnerships, store, newUser } = setUp();
    const [alex, sam] = [newUser('Alex'), newUser('Sam')];
    const invite = await partnerships.repositoryFor({ id: alex, name: 'Alex' }).createInvite();
    if (invite.status !== 'inviting') throw new Error('Expected an invite');
    await partnerships.repositoryFor({ id: sam, name: 'Sam' }).join(invite.code);
    // The fake records what the database's triggers would: shared things only.
    const finish = (actorId: string) => async (title: string, shared: boolean) => {
      if (shared) store.record({ actorId, kind: 'task_done', text: title });
    };
    return {
      mine: store.repositoryFor(alex),
      partners: store.repositoryFor(sam),
      iFinishToDo: finish(alex),
      partnerFinishesToDo: finish(sam),
    };
  },
});
