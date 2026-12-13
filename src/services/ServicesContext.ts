import { createContext, useContext } from 'react';

import { type AuthService } from '@/auth/AuthService';
import { type PhoneCalendar } from '@/calendar/PhoneCalendar';
import { type ClaudeConnectionRepository, type ClaudeSetup } from '@/claude/ClaudeConnection';
import { type Haptics } from '@/celebrations/Haptics';
import { type GoalsRepository } from '@/goals/Goal';
import { type HabitsRepository } from '@/habits/Habit';
import { type LiveUpdates } from '@/live/LiveUpdates';
import { type LocalReminders } from '@/notifications/LocalReminders';
import { type NotificationSettingsRepository } from '@/notifications/NotificationSettings';
import { type NotificationTaps } from '@/notifications/NotificationTaps';
import { type PushTokenRepository, type PushTokenSource } from '@/notifications/PushTokens';
import { type PartnershipRepository } from '@/partnership/Partnership';
import { type ProfileRepository } from '@/profile/Profile';
import { type AppUpdates } from '@/release/AppUpdates';
import { type StreakService } from '@/streaks/Streak';
import { type StreakNoticeStore } from '@/streaks/streakNotices';
import { type TasksRepository } from '@/tasks/Task';
import { type PartnerDayRepository } from '@/together/PartnerDay';
import { type TogetherRepository } from '@/together/Together';
import { type HomeScreenWidget } from '@/widget/HomeScreenWidget';
import { type WidgetPreferencesStore } from '@/widget/widgetPreferences';
import { type XpRepository } from '@/xp/Xp';

/** Everything the app talks to outside itself. Tests provide fakes for all of it. */
export type AppServices = {
  /** Newer Android builds, offered from Today. */
  appUpdates: AppUpdates;
  auth: AuthService;
  calendar: PhoneCalendar;
  claudeConnection: ClaudeConnectionRepository;
  /** Null where Claude isn't set up, which hides its settings. */
  claudeSetup: ClaudeSetup | null;
  goals: GoalsRepository;
  habits: HabitsRepository;
  haptics: Haptics;
  /** Belay's Android home-screen widget, redrawn after changes. */
  homeScreenWidget: HomeScreenWidget;
  live: LiveUpdates;
  notificationSettings: NotificationSettingsRepository;
  notificationTaps: NotificationTaps;
  /** The partner's shared habits and to-dos for their day. */
  partnerDay: PartnerDayRepository;
  partnership: PartnershipRepository;
  profile: ProfileRepository;
  /** This phone's push token, and the user's registered phones. */
  pushToken: PushTokenSource;
  pushTokens: PushTokenRepository;
  /** The reminders waiting on this phone. */
  reminders: LocalReminders;
  streaks: StreakService;
  /** Which "streak is safe" note this phone has shown. */
  streakNotices: StreakNoticeStore;
  tasks: TasksRepository;
  together: TogetherRepository;
  /** What this phone's widget lists. */
  widgetPreferences: WidgetPreferencesStore;
  xp: XpRepository;
};

export const ServicesContext = createContext<AppServices | null>(null);

export function useServices(): AppServices {
  const services = useContext(ServicesContext);
  if (!services) throw new Error('useServices must be used inside a ServicesContext provider');
  return services;
}
