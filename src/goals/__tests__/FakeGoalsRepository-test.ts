import { FakePartnershipStore } from '@/partnership/FakePartnershipRepository';

import { describeGoalsContract } from '../testing/goalsContract';
import { FakeGoalStore } from '../FakeGoalsRepository';

const partnerships = new FakePartnershipStore();
const store = new FakeGoalStore((userId) => partnerships.partnerOf(userId));
let users = 0;

describeGoalsContract('FakeGoalsRepository', {
  newUser: async () => store.repositoryFor(`user-${++users}`),
  newPartners: async () => {
    const [a, b] = [`user-${++users}`, `user-${++users}`];
    const invite = await partnerships.repositoryFor({ id: a, name: 'A' }).createInvite();
    if (invite.status !== 'inviting') throw new Error('Expected an invite');
    await partnerships.repositoryFor({ id: b, name: 'B' }).join(invite.code);
    return [store.repositoryFor(a), store.repositoryFor(b)];
  },
});
