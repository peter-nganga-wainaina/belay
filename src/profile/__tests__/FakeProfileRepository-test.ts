import { FakeProfileRepository } from '../FakeProfileRepository';
import { describeProfileContract } from '../testing/profileContract';

describeProfileContract('FakeProfileRepository', {
  newUser: async ({ name, timeZone }) => new FakeProfileRepository({ name, timeZone }),
});
