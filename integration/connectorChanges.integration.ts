// Claude changing things in Belay through the connector, with the user's permission and without.

import { SupabaseClaudeConnection } from '@/claude/SupabaseClaudeConnection';

import { connectClaude } from './claude';
import { newPartnerClients, newSignedInClient } from './localSupabase';

const MADE_UP_ID = '00000000-0000-4000-8000-000000000000';

async function connectedWithFullAccess() {
  const user = await newSignedInClient();
  await new SupabaseClaudeConnection(user).setAccess('full');
  return { user, claude: await connectClaude(user) };
}

describe('Claude with full access', () => {
  it('adds, edits and ticks to-dos', async () => {
    const { claude } = await connectedWithFullAccess();

    const todo = await claude.call('add_todo', { title: 'Book flights', dueDate: '2030-01-02' });
    await claude.call('edit_todo', { todoId: todo.id, title: 'Book the flights' });
    await claude.call('set_todo_done', { todoId: todo.id });

    const { open, done } = await claude.call('list_todos');
    expect(open).toEqual([]);
    expect(done).toMatchObject([{ title: 'Book the flights', shared: false }]);
    expect(await claude.call('set_todo_done', { todoId: todo.id, done: false })).toMatchObject({
      dueDate: '2030-01-02',
      done: false,
    });
  });

  it('adds, edits and ticks habits', async () => {
    const { claude } = await connectedWithFullAccess();

    const habit = await claude.call('add_habit', { title: 'Read' });
    await claude.call('edit_habit', { habitId: habit.id, minutes: 20 });
    await claude.call('set_habit_done', { habitId: habit.id });
    expect((await claude.call('list_habits')).habits).toMatchObject([
      { title: 'Read', minutes: 20, doneOnThisWeek: [expect.any(String)] },
    ]);

    await claude.call('set_habit_done', { habitId: habit.id, done: false });
    expect((await claude.call('list_habits')).habits[0].doneOnThisWeek).toEqual([]);
  });

  it('adds a goal, shapes its steps and completes the next one', async () => {
    const { claude } = await connectedWithFullAccess();

    const goal = await claude.call('add_goal', { title: 'Run', firstStep: 'Race' });
    const { steps } = await claude.call('add_goal_step', { goalId: goal.id, title: 'Shoes' });
    await claude.call('move_goal_step', { stepId: steps[1].id, direction: 'earlier' });
    await claude.call('edit_goal_step', { stepId: steps[1].id, title: 'Buy shoes' });
    await claude.call('edit_goal', { goalId: goal.id, title: 'Run a 10k' });
    const after = await claude.call('complete_goal_step', { stepId: steps[1].id });

    expect(after).toMatchObject({
      title: 'Run a 10k',
      steps: [
        { title: 'Buy shoes', doneOn: expect.any(String) },
        { title: 'Race', doneOn: null, isNext: true },
      ],
    });
  });

  it("cannot change what the partner shares, and says it isn't the user's", async () => {
    const [user, partner] = await newPartnerClients();
    await new SupabaseClaudeConnection(user).setAccess('full');
    const { data: theirs } = await partner
      .from('tasks')
      .insert({ title: 'Theirs', shared: true })
      .select('id')
      .single();
    const claude = await connectClaude(user);

    await expect(claude.call('set_todo_done', { todoId: theirs!.id })).rejects.toThrow(
      "isn't one of the user's own items",
    );
    const { data } = await partner.from('tasks').select('done_at').eq('id', theirs!.id).single();
    expect(data).toEqual({ done_at: null });
  });
});

describe('Claude with read-only access', () => {
  it('has every change refused, with how to allow it', async () => {
    const user = await newSignedInClient();
    const { data: habit } = await user
      .from('habits')
      .insert({ title: 'Read', remind_at: '19:00' })
      .select('id')
      .single();
    const claude = await connectClaude(user);
    const inputs: Record<string, object> = {
      set_habit_done: { habitId: habit!.id },
      set_todo_done: { todoId: MADE_UP_ID },
      complete_goal_step: { stepId: MADE_UP_ID },
      add_todo: { title: 'a' },
      edit_todo: { todoId: MADE_UP_ID, title: 'a' },
      add_habit: { title: 'a' },
      edit_habit: { habitId: MADE_UP_ID, title: 'a' },
      add_goal: { title: 'a', firstStep: 'b' },
      edit_goal: { goalId: MADE_UP_ID, title: 'a' },
      add_goal_step: { goalId: MADE_UP_ID, title: 'a' },
      edit_goal_step: { stepId: MADE_UP_ID, title: 'a' },
      move_goal_step: { stepId: MADE_UP_ID, direction: 'later' },
    };
    const changing = (await claude.listTools()).filter((tool) => !tool.annotations.readOnlyHint);
    expect(changing.map((tool) => tool.name).sort()).toEqual(Object.keys(inputs).sort());

    for (const [tool, input] of Object.entries(inputs)) {
      await expect(claude.call(tool, input)).rejects.toThrow(/read-only.*Settings › Claude/);
    }
  });

  it('can change things from the very next request once the user allows it', async () => {
    const user = await newSignedInClient();
    const claude = await connectClaude(user);
    await expect(claude.call('add_todo', { title: 'a' })).rejects.toThrow('read-only');

    await new SupabaseClaudeConnection(user).setAccess('full');

    expect(await claude.call('add_todo', { title: 'a' })).toMatchObject({ title: 'a' });
  });
});
