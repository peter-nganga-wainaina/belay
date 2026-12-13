import { Platform } from 'react-native';

import { SupabaseAuthService } from '@/auth/SupabaseAuthService';
import { ExpoPhoneCalendar, UnavailablePhoneCalendar } from '@/calendar/ExpoPhoneCalendar';
import { claudeSetup } from '@/claude/claudeSetup';
import { SupabaseClaudeConnection } from '@/claude/SupabaseClaudeConnection';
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
import { SupabasePartnerDayRepository } from '@/together/SupabasePartnerDayRepository';
import { SupabaseTogetherRepository } from '@/together/SupabaseTogetherRepository';
import { AndroidHomeScreenWidget } from '@/widget/AndroidHomeScreenWidget';
import { NoHomeScreenWidget } from '@/widget/HomeScreenWidget';
import { SecureStoreWidgetPreferences } from '@/widget/SecureStoreWidgetPreferences';
import { SupabaseXpRepository } from '@/xp/SupabaseXpRepository';
import { SecureStoreStreakNotices } from '@/streaks/SecureStoreStreakNotices';

import { type AppServices } from './ServicesContext';

/** The real services, backed by Supabase. Screen tests replace this module with fakes. */
export function realServices(): AppServices {
  const isPhone = Platform.OS !== 'web';
  if (isPhone) showNotificationsWhileOpen();
  const auth = new SupabaseAuthService(supabase);
  const goals = new SupabaseGoalsRepository(supabase);
  const habits = new SupabaseHabitsRepository(supabase);
  const profile = new SupabaseProfileRepository(supabase);
  const streaks = new SupabaseStreakService(supabase);
  const tasks = new SupabaseTasksRepository(supabase);
  const widgetPreferences = new SecureStoreWidgetPreferences();
  return {
    appUpdates: realAppUpdates(),
    auth,
    calendar: isPhone ? new ExpoPhoneCalendar() : new UnavailablePhoneCalendar(),
    claudeConnection: new SupabaseClaudeConnection(supabase),
    claudeSetup: claudeSetup(),
    goals,
    habits,
    haptics: new ExpoHaptics(),
    homeScreenWidget:
      Platform.OS === 'android'
        ? new AndroidHomeScreenWidget({
            auth,
            profile,
            tasks,
            habits,
            goals,
            streaks,
            widgetPreferences,
          })
        : new NoHomeScreenWidget(),
    live: new SupabaseLiveUpdates(supabase),
    notificationSettings: new SupabaseNotificationSettingsRepository(supabase),
    notificationTaps: isPhone ? new ExpoNotificationTaps() : new NoNotificationTaps(),
    partnerDay: new SupabasePartnerDayRepository(supabase),
    partnership: new SupabasePartnershipRepository(supabase),
    profile,
    pushToken: new ExpoPushTokenSource(),
    pushTokens: new SupabasePushTokenRepository(supabase),
    reminders: isPhone ? new ExpoLocalReminders() : new UnavailableLocalReminders(),
    streakNotices: new SecureStoreStreakNotices(),
    streaks,
    tasks,
    together: new SupabaseTogetherRepository(supabase),
    widgetPreferences,
    xp: new SupabaseXpRepository(supabase),
  };
}
