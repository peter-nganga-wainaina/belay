import { FakePartnershipStore } from '../FakePartnershipRepository';
import { describePartnershipContract } from '../testing/partnershipContract';

const store = new FakePartnershipStore();
let users = 0;

describePartnershipContract('FakePartnershipRepository', {
  newUser: async (name) => store.repositoryFor({ id: `user-${++users}`, name }),
});

describe('FakePartnershipRepository', () => {
  test('a code stops working after seven days, as the database’s does', async () => {
    let now = new Date('2026-03-01T12:00:00Z');
    const clockStore = new FakePartnershipStore(() => now);
    const alex = clockStore.repositoryFor({ id: 'alex', name: 'Alex' });
    const sam = clockStore.repositoryFor({ id: 'sam', name: 'Sam' });
    const invite = await alex.createInvite();
    if (invite.status !== 'inviting') throw new Error('Expected an invite');

    now = new Date('2026-03-08T12:00:01Z');

    await expect(sam.join(invite.code)).rejects.toMatchObject({ kind: 'code_not_found' });
  });
});
