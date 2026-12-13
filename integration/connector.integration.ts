import { SupabaseTasksRepository } from '@/tasks/SupabaseTasksRepository';

import { callConnector, connectClaude } from './claude';
import { newPartnerClients, newSignedInClient } from './localSupabase';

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

  it('answers every reading tool, and never with what the partner keeps private', async () => {
    const [user, partner] = await newPartnerClients();
    await partner.from('tasks').insert([
      { title: 'Book flights', shared: true },
      { title: 'Secret to-do', shared: false },
    ]);
    const claude = await connectClaude(user);

    const answers: Record<string, unknown> = {};
    for (const { name, annotations } of await claude.listTools()) {
      if (annotations.readOnlyHint) answers[name] = await claude.call(name);
    }

    expect(Object.keys(answers).sort()).toEqual([
      'get_partner',
      'get_today',
      'list_goals',
      'list_habits',
      'list_todos',
    ]);
    expect(JSON.stringify(answers)).toContain('Book flights');
    expect(JSON.stringify(answers)).not.toContain('Secret');
  });
});
