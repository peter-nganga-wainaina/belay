import { type ProfileRepository } from '../Profile';

export type ProfileContractHarness = {
  /** Storage as seen by a brand-new user who signed up with this name and time zone. */
  newUser: (signUp: { name: string; timeZone: string }) => Promise<ProfileRepository>;
};

export function describeProfileContract(name: string, harness: ProfileContractHarness) {
  describe(`${name} follows the profile contract`, () => {
    test('a new user has the name and time zone they signed up with, and 1 rest day', async () => {
      const profiles = await harness.newUser({ name: 'Alex', timeZone: 'Pacific/Auckland' });

      expect(await profiles.getMine()).toEqual({
        name: 'Alex',
        timeZone: 'Pacific/Auckland',
        restDaysPerWeek: 1,
      });
    });

    test('each user sees their own profile', async () => {
      const alex = await harness.newUser({ name: 'Alex', timeZone: 'UTC' });
      const sam = await harness.newUser({ name: 'Sam', timeZone: 'Asia/Tokyo' });

      expect(await alex.getMine()).toMatchObject({ name: 'Alex', timeZone: 'UTC' });
      expect(await sam.getMine()).toMatchObject({ name: 'Sam', timeZone: 'Asia/Tokyo' });
    });
  });
}
