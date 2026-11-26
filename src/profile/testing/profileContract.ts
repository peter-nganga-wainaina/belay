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

    test('a user can change their name, time zone and rest days', async () => {
      const profiles = await harness.newUser({ name: 'Alex', timeZone: 'UTC' });

      const changed = await profiles.updateMine({
        name: 'Alex R',
        timeZone: 'Asia/Tokyo',
        restDaysPerWeek: 2,
      });

      const expected = { name: 'Alex R', timeZone: 'Asia/Tokyo', restDaysPerWeek: 2 };
      expect(changed).toEqual(expected);
      expect(await profiles.getMine()).toEqual(expected);
    });

    test('changing one setting leaves the others alone', async () => {
      const profiles = await harness.newUser({ name: 'Alex', timeZone: 'Asia/Tokyo' });

      await profiles.updateMine({ restDaysPerWeek: 0 });

      expect(await profiles.getMine()).toEqual({
        name: 'Alex',
        timeZone: 'Asia/Tokyo',
        restDaysPerWeek: 0,
      });
    });

    test('a name is saved without the spaces around it', async () => {
      const profiles = await harness.newUser({ name: 'Alex', timeZone: 'UTC' });

      await profiles.updateMine({ name: '  Sam  ' });

      expect((await profiles.getMine()).name).toBe('Sam');
    });

    test.each([
      ['a blank name', { name: '   ' }],
      ['a name over 50 characters', { name: 'x'.repeat(51) }],
      ['an unknown time zone', { timeZone: 'Mars/Olympus_Mons' }],
      ['more than 3 rest days', { restDaysPerWeek: 4 }],
      ['fewer than 0 rest days', { restDaysPerWeek: -1 }],
    ])('%s is refused and nothing changes', async (_, changes) => {
      const profiles = await harness.newUser({ name: 'Alex', timeZone: 'UTC' });

      await expect(profiles.updateMine(changes)).rejects.toThrow();

      expect(await profiles.getMine()).toEqual({
        name: 'Alex',
        timeZone: 'UTC',
        restDaysPerWeek: 1,
      });
    });

    test("changing your profile doesn't touch anyone else's", async () => {
      const alex = await harness.newUser({ name: 'Alex', timeZone: 'UTC' });
      const sam = await harness.newUser({ name: 'Sam', timeZone: 'UTC' });

      await alex.updateMine({ name: 'Alex R' });

      expect((await sam.getMine()).name).toBe('Sam');
    });
  });
}
