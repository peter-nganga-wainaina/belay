import { SupabaseNotificationSettingsRepository } from '@/notifications/SupabaseNotificationSettingsRepository';
import { describeNotificationSettingsContract } from '@/notifications/testing/notificationSettingsContract';

import { newSignedInClient } from './localSupabase';

describeNotificationSettingsContract('SupabaseNotificationSettingsRepository', {
  newUser: async () => new SupabaseNotificationSettingsRepository(await newSignedInClient()),
});
