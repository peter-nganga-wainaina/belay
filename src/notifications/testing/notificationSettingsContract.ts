import { type NotificationSettingsRepository } from '../NotificationSettings';

export type NotificationSettingsContractHarness = {
  /** Storage as seen by a brand-new signed-in user. */
  newUser: () => Promise<NotificationSettingsRepository>;
};

const DEFAULTS = {
  remindersOn: true,
  checkInAt: '20:00',
  quietHours: { start: '22:00', end: '07:00' },
};

export function describeNotificationSettingsContract(
  name: string,
  harness: NotificationSettingsContractHarness,
) {
  describe(`${name} follows the notification settings contract`, () => {
    test('a new user has reminders on, an 8pm check-in and quiet hours from 10pm to 7am', async () => {
      const settings = await harness.newUser();

      expect(await settings.getMine()).toEqual(DEFAULTS);
    });

    test('a user can change every setting', async () => {
      const settings = await harness.newUser();
      const changed = {
        remindersOn: false,
        checkInAt: '21:30',
        quietHours: { start: '23:00', end: '06:30' },
      };

      expect(await settings.updateMine(changed)).toEqual(changed);
      expect(await settings.getMine()).toEqual(changed);
    });

    test('changing one setting leaves the others alone', async () => {
      const settings = await harness.newUser();

      await settings.updateMine({ checkInAt: '19:15' });

      expect(await settings.getMine()).toEqual({ ...DEFAULTS, checkInAt: '19:15' });
    });

    test.each([
      ['quiet hours that start when they end', { quietHours: { start: '07:00', end: '07:00' } }],
      ['a check-in time that is not a time', { checkInAt: '25:00' }],
    ])('%s are refused and nothing changes', async (_, changes) => {
      const settings = await harness.newUser();

      await expect(settings.updateMine(changes)).rejects.toThrow();

      expect(await settings.getMine()).toEqual(DEFAULTS);
    });

    test("changing your settings doesn't touch anyone else's", async () => {
      const alex = await harness.newUser();
      const sam = await harness.newUser();

      await alex.updateMine({ remindersOn: false });

      expect(await sam.getMine()).toEqual(DEFAULTS);
    });
  });
}
