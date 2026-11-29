import { FakePushTokenStore } from '../FakePushTokenStore';
import { describePushTokensContract } from '../testing/pushTokensContract';

describePushTokensContract('FakePushTokenStore', {
  newUsers: async () => {
    const store = new FakePushTokenStore();
    return {
      alex: store.repositoryFor('alex'),
      sam: store.repositoryFor('sam'),
      ownersOf: async (token) => store.ownersOf(token) as ('alex' | 'sam')[],
    };
  },
});
