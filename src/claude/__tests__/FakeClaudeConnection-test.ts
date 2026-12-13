import { FakeClaudeConnection } from '../FakeClaudeConnection';
import { describeClaudeConnectionContract } from '../testing/claudeConnectionContract';

describeClaudeConnectionContract('FakeClaudeConnection', {
  newUser: async () => {
    const repository = new FakeClaudeConnection();
    return { repository, connect: async () => repository.connect() };
  },
});
