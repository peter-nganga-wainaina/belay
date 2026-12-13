// One description of how the Together data behaves, run against the fake (unit tests) and real
// Supabase, where database triggers record the activity (integration tests).

import { type TogetherRepository, TogetherError } from '../Together';

export type TogetherPair = {
  mine: TogetherRepository;
  partners: TogetherRepository;
  /** Finishes a to-do the way the app does; the database records it if it is shared. */
  iFinishToDo: (title: string, shared: boolean) => Promise<void>;
  partnerFinishesToDo: (title: string, shared: boolean) => Promise<void>;
};

export type TogetherContractHarness = {
  /** A brand-new signed-in user with this name and no partner. */
  newUser: (name: string) => Promise<TogetherRepository>;
  /** Two brand-new users, Alex (mine) and Sam (partners), paired. */
  newPartners: () => Promise<TogetherPair>;
};

const NEW_CARD = { streak: 0, xp: 0, habitsDone: 0, habitsTotal: 0 };

export function describeTogetherContract(name: string, harness: TogetherContractHarness) {
  describe(`${name} follows the Together contract`, () => {
    test('without a partner, the summary has only the user, and there is no activity', async () => {
      const alex = await harness.newUser('Alex');

      expect(await alex.getSummary()).toEqual({ me: { name: 'Alex', ...NEW_CARD }, partner: null });
      expect(await alex.listActivity()).toEqual([]);
    });

    test('partners each see both cards', async () => {
      const { mine, partners } = await harness.newPartners();

      expect(await mine.getSummary()).toEqual({
        me: { name: 'Alex', ...NEW_CARD },
        partner: { name: 'Sam', ...NEW_CARD },
      });
      expect((await partners.getSummary()).partner?.name).toBe('Alex');
    });

    test('the feed has both users’ shared progress, newest first, marked by who', async () => {
      const { mine, iFinishToDo, partnerFinishesToDo } = await harness.newPartners();
      await iFinishToDo('Book dentist', true);
      await partnerFinishesToDo('Buy paint', true);

      const feed = await mine.listActivity();

      expect(feed.map(({ by, kind, text }) => ({ by, kind, text }))).toEqual([
        { by: 'partner', kind: 'task_done', text: 'Buy paint' },
        { by: 'me', kind: 'task_done', text: 'Book dentist' },
      ]);
      expect(feed.every((entry) => entry.at instanceof Date && !entry.hearted)).toBe(true);
    });

    test('private progress never reaches the feed', async () => {
      const { mine, partners, partnerFinishesToDo } = await harness.newPartners();
      await partnerFinishesToDo('Call bank', false);

      expect(await mine.listActivity()).toEqual([]);
      expect(await partners.listActivity()).toEqual([]);
    });

    test('a heart on the partner’s entry shows for both, and can be taken back', async () => {
      const { mine, partners, partnerFinishesToDo } = await harness.newPartners();
      await partnerFinishesToDo('Buy paint', true);
      const [entry] = await mine.listActivity();

      await mine.setHeart(entry!.id, true);
      await mine.setHeart(entry!.id, true);

      expect((await mine.listActivity())[0]?.hearted).toBe(true);
      expect((await partners.listActivity())[0]?.hearted).toBe(true);

      await mine.setHeart(entry!.id, false);

      expect((await partners.listActivity())[0]?.hearted).toBe(false);
    });

    test('users cannot heart their own entries', async () => {
      const { mine, iFinishToDo } = await harness.newPartners();
      await iFinishToDo('Book dentist', true);
      const [entry] = await mine.listActivity();

      await expect(mine.setHeart(entry!.id, true)).rejects.toThrow();
      expect((await mine.listActivity())[0]?.hearted).toBe(false);
    });

    test('a nudge shows in both feeds, from the sender', async () => {
      const { mine, partners } = await harness.newPartners();

      await mine.send('nudge');

      expect((await mine.listActivity()).map(({ by, kind }) => ({ by, kind }))).toEqual([
        { by: 'me', kind: 'nudge' },
      ]);
      expect((await partners.listActivity()).map(({ by, kind }) => ({ by, kind }))).toEqual([
        { by: 'partner', kind: 'nudge' },
      ]);
    });

    test('a second nudge within the hour is refused, and not saved', async () => {
      const { mine } = await harness.newPartners();
      await mine.send('nudge');

      await expect(mine.send('nudge')).rejects.toEqual(
        expect.objectContaining({ kind: 'nudge_too_soon' }),
      );
      await expect(mine.send('nudge')).rejects.toBeInstanceOf(TogetherError);
      expect(await mine.listActivity()).toHaveLength(1);
    });

    test('cheers are not limited', async () => {
      const { mine, partners } = await harness.newPartners();

      await mine.send('cheer');
      await mine.send('cheer');

      expect((await partners.listActivity()).map(({ kind }) => kind)).toEqual(['cheer', 'cheer']);
    });

    test('without a partner, nothing can be sent', async () => {
      const alex = await harness.newUser('Alex');

      await expect(alex.send('cheer')).rejects.toEqual(
        expect.objectContaining({ kind: 'not_partnered' }),
      );
    });
  });
}
