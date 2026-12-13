import { SupabaseTasksRepository } from '@/tasks/SupabaseTasksRepository';

import { callConnector, connectClaude } from './claude';
import { newSignedInClient } from './localSupabase';

describe('the Claude connector', () => {
  it('answers "what’s left today" for the user who connected it', async () => {
    const user = await newSignedInClient({ timeZone: 'Asia/Tokyo' });
    await new SupabaseTasksRepository(user).add({
      title: 'Call bank',
      dueDate: null,
      shared: false,
    });

    const claude = await connectClaude(user);
    const today = await claude.call('get_today');

    expect(today.timeZone).toBe('Asia/Tokyo');
    expect(today.left.todos).toEqual([expect.objectContaining({ title: 'Call bank' })]);
  });

  it('tells a signed-out caller where to sign in', async () => {
    const response = await callConnector({ jsonrpc: '2.0', id: 1, method: 'tools/list' });
    expect(response.status).toBe(401);
    expect(response.headers.get('www-authenticate')).toContain('/mcp/oauth-protected-resource');
  });
});
