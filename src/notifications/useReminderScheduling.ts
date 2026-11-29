import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { useHabitsForDay } from '@/habits/useHabits';
import { useProfile } from '@/profile/useProfile';
import { useServices } from '@/services/ServicesContext';
import { localDate } from '@/time/localDate';

import { reminderPlan } from './reminderPlan';
import { syncReminders } from './syncReminders';
import { useNotificationSettings } from './useNotificationSettings';

/**
 * While signed in, keeps the phone's waiting reminders in step with habits, today's ticks and
 * the notification settings. Coming back to the app re-plans too, so the week keeps rolling on.
 */
export function useReminderScheduling(): void {
  const { reminders } = useServices();
  const profile = useProfile().data;
  const settings = useNotificationSettings().data;
  const [openedAt, setOpenedAt] = useState(() => new Date());
  const today = profile ? localDate(openedAt, profile.timeZone) : undefined;
  const habits = useHabitsForDay(today).data;

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') setOpenedAt(new Date());
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (!profile || !settings || !habits) return;
    const plan = reminderPlan({
      now: new Date(),
      timeZone: profile.timeZone,
      settings,
      habits: habits.habits,
      logs: habits.logs,
    });
    syncReminders(reminders, plan).catch((error: unknown) =>
      console.error('Could not schedule reminders', error),
    );
  }, [reminders, profile, settings, habits, openedAt]);
}
