import { SupabaseAuthService } from '@/auth/SupabaseAuthService';
import { SupabaseGoalsRepository } from '@/goals/SupabaseGoalsRepository';
import { SupabaseHabitsRepository } from '@/habits/SupabaseHabitsRepository';
import { supabase } from '@/lib/supabase';
import { SupabaseLiveUpdates } from '@/live/SupabaseLiveUpdates';
import { SupabaseNotificationSettingsRepository } from '@/notifications/SupabaseNotificationSettingsRepository';
import { SupabasePartnershipRepository } from '@/partnership/SupabasePartnershipRepository';
import { SupabaseProfileRepository } from '@/profile/SupabaseProfileRepository';
import { SupabaseStreakService } from '@/streaks/SupabaseStreakService';
import { SupabaseTasksRepository } from '@/tasks/SupabaseTasksRepository';
import { SupabaseTogetherRepository } from '@/together/SupabaseTogetherRepository';

import { type AppServices } from './ServicesContext';

/** The real services, backed by Supabase. Screen tests replace this module with fakes. */
export function realServices(): AppServices {
  return {
    auth: new SupabaseAuthService(supabase),
    goals: new SupabaseGoalsRepository(supabase),
    habits: new SupabaseHabitsRepository(supabase),
    live: new SupabaseLiveUpdates(supabase),
    notificationSettings: new SupabaseNotificationSettingsRepository(supabase),
    partnership: new SupabasePartnershipRepository(supabase),
    profile: new SupabaseProfileRepository(supabase),
    streaks: new SupabaseStreakService(supabase),
    tasks: new SupabaseTasksRepository(supabase),
    together: new SupabaseTogetherRepository(supabase),
  };
}
