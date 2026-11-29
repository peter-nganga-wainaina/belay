import { FakeNotificationSettingsRepository } from '../FakeNotificationSettingsRepository';
import { describeNotificationSettingsContract } from '../testing/notificationSettingsContract';

describeNotificationSettingsContract('FakeNotificationSettingsRepository', {
  newUser: async () => new FakeNotificationSettingsRepository(),
});
