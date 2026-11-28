// One description of how partnerships behave, run against the fake (unit tests) and real
// Supabase with its database functions and Row Level Security (integration tests).

import { type Partnership, PartnershipError, type PartnershipRepository } from '../Partnership';

export type PartnershipContractHarness = {
  /** Partnerships as seen by a brand-new signed-in user with this name. */
  newUser: (name: string) => Promise<PartnershipRepository>;
};

const CODE_FORMAT = /^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{4}-[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{4}$/;
const HOUR = 60 * 60 * 1000;

function codeOf(partnership: Partnership): string {
  if (partnership.status !== 'inviting')
    throw new Error(`Expected an invite, got ${partnership.status}`);
  return partnership.code;
}

async function refusal(attempt: Promise<unknown>) {
  const error = await attempt.then(
    () => undefined,
    (e: unknown) => e,
  );
  if (!(error instanceof PartnershipError))
    throw new Error(`Expected a PartnershipError, got ${String(error)}`);
  return error.kind;
}

export function describePartnershipContract(name: string, harness: PartnershipContractHarness) {
  describe(`${name} follows the partnership contract`, () => {
    async function pair() {
      const alex = await harness.newUser('Alex');
      const sam = await harness.newUser('Sam');
      await sam.join(codeOf(await alex.createInvite()));
      return { alex, sam };
    }

    test('a new user has no partner', async () => {
      const alex = await harness.newUser('Alex');

      expect(await alex.getMine()).toEqual({ status: 'none' });
    });

    test('an invite has a readable code and lasts seven days', async () => {
      const alex = await harness.newUser('Alex');

      const invite = await alex.createInvite();

      expect(codeOf(invite)).toMatch(CODE_FORMAT);
      if (invite.status !== 'inviting') throw new Error('unreachable');
      const sevenDays = Date.now() + 7 * 24 * HOUR;
      expect(Math.abs(invite.expiresAt.getTime() - sevenDays)).toBeLessThan(HOUR);
      expect(await alex.getMine()).toEqual(invite);
    });

    test('entering the code pairs the two users, each seeing the other by name', async () => {
      const { alex, sam } = await pair();

      expect(await sam.getMine()).toMatchObject({ status: 'partnered', partner: { name: 'Alex' } });
      expect(await alex.getMine()).toMatchObject({ status: 'partnered', partner: { name: 'Sam' } });
    });

    test('joining returns the new partnership', async () => {
      const alex = await harness.newUser('Alex');
      const sam = await harness.newUser('Sam');

      const joined = await sam.join(codeOf(await alex.createInvite()));

      expect(joined).toEqual(await sam.getMine());
    });

    test('a code can be typed in lower case, with a space or without the dash', async () => {
      for (const retype of [
        (c: string) => c.toLowerCase(),
        (c: string) => c.replace('-', ' '),
        (c: string) => c.replace('-', ''),
      ]) {
        const alex = await harness.newUser('Alex');
        const sam = await harness.newUser('Sam');

        await sam.join(retype(codeOf(await alex.createInvite())));

        expect((await sam.getMine()).status).toBe('partnered');
      }
    });

    test('a new invite cancels the old code', async () => {
      const alex = await harness.newUser('Alex');
      const sam = await harness.newUser('Sam');
      const oldCode = codeOf(await alex.createInvite());

      const newCode = codeOf(await alex.createInvite());

      expect(newCode).not.toBe(oldCode);
      expect(await refusal(sam.join(oldCode))).toBe('code_not_found');
    });

    test('an unknown code is refused', async () => {
      const sam = await harness.newUser('Sam');

      expect(await refusal(sam.join('ZZZZ-ZZZZ'))).toBe('code_not_found');
    });

    test('a user cannot join their own invite', async () => {
      const alex = await harness.newUser('Alex');

      expect(await refusal(alex.join(codeOf(await alex.createInvite())))).toBe('own_code');
    });

    test('a used code cannot be used again', async () => {
      const alex = await harness.newUser('Alex');
      const sam = await harness.newUser('Sam');
      const casey = await harness.newUser('Casey');
      const code = codeOf(await alex.createInvite());
      await sam.join(code);

      expect(await refusal(casey.join(code))).toBe('code_not_found');
    });

    test('a user with a partner can neither invite nor join someone else', async () => {
      const { sam } = await pair();
      const casey = await harness.newUser('Casey');
      const caseysCode = codeOf(await casey.createInvite());

      expect(await refusal(sam.createInvite())).toBe('already_partnered');
      expect(await refusal(sam.join(caseysCode))).toBe('already_partnered');
    });

    test('joining someone cancels the user’s own invite', async () => {
      const alex = await harness.newUser('Alex');
      const sam = await harness.newUser('Sam');
      const casey = await harness.newUser('Casey');
      const samsCode = codeOf(await sam.createInvite());

      await sam.join(codeOf(await alex.createInvite()));

      expect(await refusal(casey.join(samsCode))).toBe('code_not_found');
    });

    test('leaving ends the partnership for both users', async () => {
      const { alex, sam } = await pair();

      await sam.leave();

      expect(await sam.getMine()).toEqual({ status: 'none' });
      expect(await alex.getMine()).toEqual({ status: 'none' });
    });

    test('leaving while inviting cancels the code', async () => {
      const alex = await harness.newUser('Alex');
      const sam = await harness.newUser('Sam');
      const code = codeOf(await alex.createInvite());

      await alex.leave();

      expect(await alex.getMine()).toEqual({ status: 'none' });
      expect(await refusal(sam.join(code))).toBe('code_not_found');
    });

    test('after a partner leaves, both can pair again', async () => {
      const { alex, sam } = await pair();
      await sam.leave();

      await sam.join(codeOf(await alex.createInvite()));

      expect((await alex.getMine()).status).toBe('partnered');
    });
  });
}
