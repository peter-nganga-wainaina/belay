import { SupabaseAuthService } from '@/auth/SupabaseAuthService';
import { SupabaseGoalsRepository } from '@/goals/SupabaseGoalsRepository';
import { SupabaseHabitsRepository } from '@/habits/SupabaseHabitsRepository';
import { supabase } from '@/lib/supabase';
import { SupabaseProfileRepository } from '@/profile/SupabaseProfileRepository';
import { SupabaseStreakService } from '@/streaks/SupabaseStreakService';
import { SupabaseTasksRepository } from '@/tasks/SupabaseTasksRepository';

import { SecureStoreWidgetPreferences } from './SecureStoreWidgetPreferences';
import { type WidgetSources } from './widgetContent';

/**
 * What the widget's background task reads: the same Supabase client and saved session as the
 * app, without the rest of the app's services (notifications, calendar...).
 */
export function widgetSources(): WidgetSources {
  return {
    auth: new SupabaseAuthService(supabase),
    profile: new SupabaseProfileRepository(supabase),
    tasks: new SupabaseTasksRepository(supabase),
    habits: new SupabaseHabitsRepository(supabase),
    goals: new SupabaseGoalsRepository(supabase),
    streaks: new SupabaseStreakService(supabase),
    widgetPreferences: new SecureStoreWidgetPreferences(),
  };
}
