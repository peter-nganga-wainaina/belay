import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { ExpoLocalReminders } from '../ExpoLocalReminders';

jest.mock('expo-notifications', () => ({
  AndroidImportance: { DEFAULT: 3, HIGH: 4 },
  SchedulableTriggerInputTypes: { DATE: 'date' },
  cancelAllScheduledNotificationsAsync: jest.fn(() => Promise.resolve()),
  deleteNotificationChannelAsync: jest.fn(() => Promise.resolve()),
  scheduleNotificationAsync: jest.fn(() => Promise.resolve('id')),
  setNotificationChannelAsync: jest.fn(() => Promise.resolve(null)),
}));

const mocked = jest.mocked(Notifications);
const REMINDER = {
  id: 'habit:h1:2026-12-12',
  at: new Date('2026-12-12T07:00:00Z'),
  title: 'Time for “Read”',
  body: 'Just 5 minutes counts.',
};

beforeEach(() => jest.clearAllMocks());

describe('on Android', () => {
  const os = Platform.OS;
  beforeAll(() => (Platform.OS = 'android'));
  afterAll(() => (Platform.OS = os));

  test('reminders go in a high-importance category, so they pop up on screen', async () => {
    await new ExpoLocalReminders().replaceAll([REMINDER]);

    expect(mocked.setNotificationChannelAsync).toHaveBeenCalledWith(
      'habit-reminders',
      expect.objectContaining({ name: 'Habit reminders', importance: 4 }),
    );
    expect(mocked.scheduleNotificationAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        identifier: REMINDER.id,
        trigger: expect.objectContaining({ date: REMINDER.at, channelId: 'habit-reminders' }),
      }),
    );
  });

  test('the old default-importance category is removed, once', async () => {
    const reminders = new ExpoLocalReminders();
    await reminders.replaceAll([REMINDER]);
    await reminders.replaceAll([REMINDER]);

    expect(mocked.deleteNotificationChannelAsync).toHaveBeenCalledTimes(1);
    expect(mocked.deleteNotificationChannelAsync).toHaveBeenCalledWith('reminders');
  });
});

test('other phones have no categories to set up', async () => {
  await new ExpoLocalReminders().replaceAll([REMINDER]);

  expect(mocked.setNotificationChannelAsync).not.toHaveBeenCalled();
  expect(mocked.deleteNotificationChannelAsync).not.toHaveBeenCalled();
  expect(mocked.scheduleNotificationAsync).toHaveBeenCalledTimes(1);
});
