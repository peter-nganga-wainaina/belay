import { type SupabaseClient } from '@supabase/supabase-js';

import { type LocalDate } from '@/time/localDate';

import { type Habit, type HabitLog, type HabitsRepository, type NewHabit } from './Habit';

type HabitRow = {
  id: string;
  title: string;
  minutes: number | null;
  remind_at: string;
  shared: boolean;
  created_at: string;
};

const COLUMNS = 'id, title, minutes, remind_at, shared, created_at';

/** HabitsRepository backed by `habits` and `habit_logs`, limited to the owner by RLS. */
export class SupabaseHabitsRepository implements HabitsRepository {
  constructor(private readonly client: SupabaseClient) {}

  async add({ title, minutes, remindAt, shared }: NewHabit): Promise<Habit> {
    const { data, error } = await this.client
      .from('habits')
      .insert({ title, minutes, remind_at: remindAt, shared })
      .select(COLUMNS)
      .single<HabitRow>();
    if (error) throw new Error(`Could not add the habit: ${error.message}`, { cause: error });
    return toHabit(data);
  }

  async listActive(): Promise<Habit[]> {
    const { data, error } = await this.client
      .from('habits')
      .select(COLUMNS)
      .is('archived_at', null)
      .returns<HabitRow[]>();
    if (error) throw new Error(`Could not load habits: ${error.message}`, { cause: error });
    return data.map(toHabit);
  }

  async listLogsSince(fromDay: LocalDate): Promise<HabitLog[]> {
    const { data, error } = await this.client
      .from('habit_logs')
      .select('habit_id, day')
      .gte('day', fromDay)
      .returns<{ habit_id: string; day: string }[]>();
    if (error) throw new Error(`Could not load habit logs: ${error.message}`, { cause: error });
    return data.map((row) => ({ habitId: row.habit_id, day: row.day }));
  }

  async setDoneOn(habitId: string, day: LocalDate, isDone: boolean): Promise<void> {
    const { error } = isDone
      ? // Already logged is fine: ignoring the duplicate keeps one log per day.
        await this.client
          .from('habit_logs')
          .upsert({ habit_id: habitId, day }, { ignoreDuplicates: true })
      : await this.client.from('habit_logs').delete().eq('habit_id', habitId).eq('day', day);
    if (error) throw new Error(`Could not update the habit: ${error.message}`, { cause: error });
  }
}

function toHabit(row: HabitRow): Habit {
  return {
    id: row.id,
    title: row.title,
    minutes: row.minutes,
    // Postgres returns times as 'HH:MM:SS'; the app works in minutes.
    remindAt: row.remind_at.slice(0, 5),
    shared: row.shared,
    createdAt: new Date(row.created_at),
  };
}
