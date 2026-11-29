import { type PushTokenRepository } from '../PushTokens';

export type PushTokensContractHarness = {
  /**
   * Two brand-new signed-in users, a phone token no one has used, and a way to see whose a token
   * is (as the push sender can).
   */
  newUsers: () => Promise<{
    alex: PushTokenRepository;
    sam: PushTokenRepository;
    ownersOf: (token: string) => Promise<('alex' | 'sam')[]>;
  }>;
};

let phones = 0;
const newPhone = () =>
  ({
    token: `ExponentPushToken[test-${Date.now()}-${(phones += 1)}]`,
    platform: 'ios',
  }) as const;

export function describePushTokensContract(name: string, harness: PushTokensContractHarness) {
  describe(`${name} follows the push tokens contract`, () => {
    test("a registered phone's token is the user's", async () => {
      const { alex, ownersOf } = await harness.newUsers();
      const PHONE = newPhone();

      await alex.register(PHONE);

      expect(await ownersOf(PHONE.token)).toEqual(['alex']);
    });

    test('registering the same phone twice is fine', async () => {
      const { alex, ownersOf } = await harness.newUsers();
      const PHONE = newPhone();

      await alex.register(PHONE);
      await alex.register(PHONE);

      expect(await ownersOf(PHONE.token)).toEqual(['alex']);
    });

    test('a phone signed in by someone else becomes theirs alone', async () => {
      const { alex, sam, ownersOf } = await harness.newUsers();
      const PHONE = newPhone();

      await alex.register(PHONE);
      await sam.register(PHONE);

      expect(await ownersOf(PHONE.token)).toEqual(['sam']);
    });

    test('unregistering removes the phone', async () => {
      const { alex, ownersOf } = await harness.newUsers();
      const PHONE = newPhone();
      await alex.register(PHONE);

      await alex.unregister(PHONE.token);

      expect(await ownersOf(PHONE.token)).toEqual([]);
    });

    test("a user can't unregister someone else's phone", async () => {
      const { alex, sam, ownersOf } = await harness.newUsers();
      const PHONE = newPhone();
      await alex.register(PHONE);

      await sam.unregister(PHONE.token);

      expect(await ownersOf(PHONE.token)).toEqual(['alex']);
    });

    test('something that is not an Expo push token is refused', async () => {
      const { alex } = await harness.newUsers();

      await expect(alex.register({ token: 'not-a-token', platform: 'ios' })).rejects.toThrow();
    });
  });
}
