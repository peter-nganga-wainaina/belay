import { type SupabaseClient } from '@supabase/supabase-js';

import { signedInUserId } from '@/lib/signedInUserId';
import { type LocalDate } from '@/time/localDate';

import {
  type Habit,
  type HabitChanges,
  type HabitLog,
  type HabitsRepository,
  type NewHabit,
} from './Habit';

export type HabitRow = {
  id: string;
  title: string;
  minutes: number | null;
  remind_at: string;
  shared: boolean;
  times_per_week: number | null;
  created_at: string;
};

export const HABIT_COLUMNS = 'id, title, minutes, remind_at, shared, times_per_week, created_at';

/** HabitsRepository backed by `habits` and `habit_logs`. Lists are the signed-in user's own. */
export class SupabaseHabitsRepository implements HabitsRepository {
  constructor(private readonly client: SupabaseClient) {}

  async add({ title, minutes, remindAt, shared, timesPerWeek }: NewHabit): Promise<Habit> {
    const { data, error } = await this.client
      .from('habits')
      .insert({ title, minutes, remind_at: remindAt, shared, times_per_week: timesPerWeek })
      .select(HABIT_COLUMNS)
      .single<HabitRow>();
    if (error) throw new Error(`Could not add the habit: ${error.message}`, { cause: error });
    return toHabit(data);
  }

  async listActive(): Promise<Habit[]> {
    const { data, error } = await this.client
      .from('habits')
      .select(HABIT_COLUMNS)
      .eq('owner_id', await signedInUserId(this.client))
      .is('archived_at', null)
      .returns<HabitRow[]>();
    if (error) throw new Error(`Could not load habits: ${error.message}`, { cause: error });
    return data.map(toHabit);
  }

  async listLogsSince(fromDay: LocalDate): Promise<HabitLog[]> {
    const { data, error } = await this.client
      .from('habit_logs')
      .select('habit_id, day, habits!inner(owner_id)')
      .eq('habits.owner_id', await signedInUserId(this.client))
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

  async update(
    habitId: string,
    { title, minutes, remindAt, shared }: HabitChanges,
  ): Promise<Habit> {
    const { data, error } = await this.client
      .from('habits')
      // Undefined fields are left out of the request, so they stay as they are.
      .update({ title, minutes, remind_at: remindAt, shared })
      .eq('id', habitId)
      .select(HABIT_COLUMNS)
      // Another user's habit matches no rows under RLS, which .single() reports as an error.
      .single<HabitRow>();
    if (error) throw new Error(`Could not change the habit: ${error.message}`, { cause: error });
    return toHabit(data);
  }

  async archive(habitId: string): Promise<void> {
    // A database function, so the archive time can't be back-dated from the app.
    const { error } = await this.client.rpc('archive_habit', { target_habit_id: habitId });
    if (error) throw new Error(`Could not archive the habit: ${error.message}`, { cause: error });
  }
}

export function toHabit(row: HabitRow): Habit {
  return {
    id: row.id,
    title: row.title,
    minutes: row.minutes,
    // Postgres returns times as 'HH:MM:SS'; the app works in minutes.
    remindAt: row.remind_at.slice(0, 5),
    shared: row.shared,
    timesPerWeek: row.times_per_week,
    createdAt: new Date(row.created_at),
  };
}
