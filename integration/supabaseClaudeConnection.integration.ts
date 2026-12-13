import { SupabaseClaudeConnection } from '@/claude/SupabaseClaudeConnection';
import { describeClaudeConnectionContract } from '@/claude/testing/claudeConnectionContract';

import { connectClaude } from './claude';
import { newSignedInClient } from './localSupabase';

describeClaudeConnectionContract('SupabaseClaudeConnection', {
  newUser: async () => {
    const user = await newSignedInClient();
    return {
      repository: new SupabaseClaudeConnection(user),
      connect: async () => void (await connectClaude(user)),
    };
  },
});
