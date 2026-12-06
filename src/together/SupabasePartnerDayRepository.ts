import { type SupabaseClient } from '@supabase/supabase-js';

import { HABIT_COLUMNS, type HabitRow, toHabit } from '@/habits/SupabaseHabitsRepository';
import { signedInUserId } from '@/lib/signedInUserId';
import { TASK_COLUMNS, type TaskRow, toTask } from '@/tasks/SupabaseTasksRepository';
import { localDate, startOfLocalDay, weekStart } from '@/time/localDate';

import { type PartnerDay, type PartnerDayRepository } from './PartnerDay';

/**
 * PartnerDayRepository backed by the tables. Row Level Security shows another user's profile
 * only to their partner, and of their habits, logs and to-dos only the shared ones, so nothing
 * private can reach this, whatever the query asks for.
 */
export class SupabasePartnerDayRepository implements PartnerDayRepository {
  constructor(private readonly client: SupabaseClient) {}

  async load(now: Date): Promise<PartnerDay | null> {
    const me = await signedInUserId(this.client);
    const profile = await this.client
      .from('profiles')
      .select('id, name, time_zone')
      .neq('id', me)
      .maybeSingle<{ id: string; name: string; time_zone: string }>();
    if (profile.error) fail('your partner', profile.error);
    if (!profile.data) return null;

    const { id: partnerId, name, time_zone: timeZone } = profile.data;
    const today = localDate(now, timeZone);
    const [habits, logs, tasks] = await Promise.all([
      this.client
        .from('habits')
        .select(HABIT_COLUMNS)
        .eq('owner_id', partnerId)
        .is('archived_at', null)
        .returns<HabitRow[]>(),
      this.client
        .from('habit_logs')
        .select('habit_id, day, habits!inner(owner_id)')
        .eq('habits.owner_id', partnerId)
        .gte('day', weekStart(today))
        .returns<{ habit_id: string; day: string }[]>(),
      this.client
        .from('tasks')
        .select(TASK_COLUMNS)
        .eq('owner_id', partnerId)
        .or(`done_at.is.null,done_at.gte.${startOfLocalDay(now, timeZone).toISOString()}`)
        .returns<TaskRow[]>(),
    ]);
    if (habits.error) fail("your partner's habits", habits.error);
    if (logs.error) fail("your partner's habit logs", logs.error);
    if (tasks.error) fail("your partner's to-dos", tasks.error);
    return {
      name,
      timeZone,
      habits: habits.data.map(toHabit),
      logs: logs.data.map((row) => ({ habitId: row.habit_id, day: row.day })),
      tasks: tasks.data.map(toTask),
    };
  }
}

function fail(what: string, error: { message: string }): never {
  throw new Error(`Could not load ${what}: ${error.message}`, { cause: error });
}
