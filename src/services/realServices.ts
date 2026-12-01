import { Platform } from 'react-native';

import { SupabaseAuthService } from '@/auth/SupabaseAuthService';
import { ExpoPhoneCalendar, UnavailablePhoneCalendar } from '@/calendar/ExpoPhoneCalendar';
import { ExpoHaptics } from '@/celebrations/ExpoHaptics';
import { SupabaseGoalsRepository } from '@/goals/SupabaseGoalsRepository';
import { SupabaseHabitsRepository } from '@/habits/SupabaseHabitsRepository';
import { supabase } from '@/lib/supabase';
import { SupabaseLiveUpdates } from '@/live/SupabaseLiveUpdates';
import {
  ExpoLocalReminders,
  showNotificationsWhileOpen,
  UnavailableLocalReminders,
} from '@/notifications/ExpoLocalReminders';
import { ExpoNotificationTaps, NoNotificationTaps } from '@/notifications/ExpoNotificationTaps';
import { ExpoPushTokenSource } from '@/notifications/ExpoPushTokenSource';
import { SupabasePushTokenRepository } from '@/notifications/SupabasePushTokenRepository';
import { SupabaseNotificationSettingsRepository } from '@/notifications/SupabaseNotificationSettingsRepository';
import { SupabasePartnershipRepository } from '@/partnership/SupabasePartnershipRepository';
import { SupabaseProfileRepository } from '@/profile/SupabaseProfileRepository';
import { realAppUpdates } from '@/release/realAppUpdates';
import { SupabaseStreakService } from '@/streaks/SupabaseStreakService';
import { SupabaseTasksRepository } from '@/tasks/SupabaseTasksRepository';
import { SupabaseTogetherRepository } from '@/together/SupabaseTogetherRepository';
import { SupabaseXpRepository } from '@/xp/SupabaseXpRepository';

import { type AppServices } from './ServicesContext';

/** The real services, backed by Supabase. Screen tests replace this module with fakes. */
export function realServices(): AppServices {
  const isPhone = Platform.OS !== 'web';
  if (isPhone) showNotificationsWhileOpen();
  return {
    appUpdates: realAppUpdates(),
    auth: new SupabaseAuthService(supabase),
    calendar: isPhone ? new ExpoPhoneCalendar() : new UnavailablePhoneCalendar(),
    goals: new SupabaseGoalsRepository(supabase),
    habits: new SupabaseHabitsRepository(supabase),
    haptics: new ExpoHaptics(),
    live: new SupabaseLiveUpdates(supabase),
    notificationSettings: new SupabaseNotificationSettingsRepository(supabase),
    notificationTaps: isPhone ? new ExpoNotificationTaps() : new NoNotificationTaps(),
    partnership: new SupabasePartnershipRepository(supabase),
    profile: new SupabaseProfileRepository(supabase),
    pushToken: new ExpoPushTokenSource(),
    pushTokens: new SupabasePushTokenRepository(supabase),
    reminders: isPhone ? new ExpoLocalReminders() : new UnavailableLocalReminders(),
    streaks: new SupabaseStreakService(supabase),
    tasks: new SupabaseTasksRepository(supabase),
    together: new SupabaseTogetherRepository(supabase),
    xp: new SupabaseXpRepository(supabase),
  };
}
