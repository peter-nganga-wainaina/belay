import { FakePartnershipStore } from '@/partnership/FakePartnershipRepository';

import { FakeTogetherStore } from '../FakeTogetherRepository';
import { describeTogetherContract } from '../testing/togetherContract';

let users = 0;

function setUp(now: () => Date = () => new Date()) {
  const partnerships = new FakePartnershipStore();
  const names = new Map<string, string>();
  const store = new FakeTogetherStore({
    partnerOf: (id) => partnerships.partnerOf(id),
    cardFor: async (id) => ({
      name: names.get(id) ?? '',
      streak: 0,
      xp: 0,
      habitsDone: 0,
      habitsTotal: 0,
    }),
    now,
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

test('an hour after a nudge, the user can nudge again', async () => {
  let clock = new Date('2026-03-01T09:00:00Z');
  const { partnerships, store, newUser } = setUp(() => clock);
  const [alex, sam] = [newUser('Alex'), newUser('Sam')];
  const invite = await partnerships.repositoryFor({ id: alex, name: 'Alex' }).createInvite();
  if (invite.status !== 'inviting') throw new Error('Expected an invite');
  await partnerships.repositoryFor({ id: sam, name: 'Sam' }).join(invite.code);
  const mine = store.repositoryFor(alex);
  await mine.send('nudge');

  clock = new Date('2026-03-01T09:59:00Z');
  await expect(mine.send('nudge')).rejects.toThrow();
  clock = new Date('2026-03-01T10:00:01Z');
  await mine.send('nudge');

  expect(await mine.listActivity()).toHaveLength(2);
});
