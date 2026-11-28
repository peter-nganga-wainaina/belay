// One description of how goal storage behaves, run against the fake (unit tests) and real
// Supabase with Row Level Security (integration tests).

import { type Goal, type GoalsRepository, type NewGoal } from '../Goal';

export type GoalsContractHarness = {
  /** Storage as seen by a brand-new signed-in user. */
  newUser: () => Promise<GoalsRepository>;
  /** Two brand-new users who are partners: storage as each of them sees it. */
  newPartners: () => Promise<[GoalsRepository, GoalsRepository]>;
};

const TRIP: NewGoal = { title: 'Plan a trip', shared: true, firstStep: 'Pick dates' };

/** The camps bottom to top, with a tick on the done ones. */
const camps = (goal: Goal | undefined) =>
  goal?.steps.map((step) => step.title + (step.doneAt ? ' ✓' : ''));

async function only(goals: GoalsRepository): Promise<Goal> {
  const [goal, ...others] = await goals.listMine();
  if (!goal || others.length > 0) throw new Error('Expected exactly one goal');
  return goal;
}

const stepId = (goal: Goal, title: string) => {
  const step = goal.steps.find((s) => s.title === title);
  if (!step) throw new Error(`No step called ${title}`);
  return step.id;
};

export function describeGoalsContract(name: string, harness: GoalsContractHarness) {
  describe(`${name} follows the goals contract`, () => {
    /** A user with the trip goal: Pick dates, Book flights, Pack. */
    async function userWithTrip() {
      const goals = await harness.newUser();
      const { id } = await goals.create(TRIP);
      await goals.addStep(id, 'Book flights');
      await goals.addStep(id, 'Pack');
      return { goals, goalId: id, goal: await only(goals) };
    }

    test('a created goal is listed with its first step, nothing done', async () => {
      const goals = await harness.newUser();

      const created = await goals.create(TRIP);

      expect(created).toMatchObject({ title: 'Plan a trip', shared: true, completedAt: null });
      expect(camps(created)).toEqual(['Pick dates']);
      expect(Number.isInteger(created.seed)).toBe(true);
      expect(await goals.listMine()).toEqual([created]);
    });

    test('a goal can stay private', async () => {
      const goals = await harness.newUser();

      expect(await goals.create({ ...TRIP, shared: false })).toMatchObject({ shared: false });
    });

    test('a blank goal or first step is refused', async () => {
      const goals = await harness.newUser();

      await expect(goals.create({ ...TRIP, title: ' ' })).rejects.toThrow();
      await expect(goals.create({ ...TRIP, firstStep: ' ' })).rejects.toThrow();
      expect(await goals.listMine()).toEqual([]);
    });

    test('goals are listed oldest first', async () => {
      const goals = await harness.newUser();
      await goals.create(TRIP);
      await goals.create({ ...TRIP, title: 'Run a 10k' });

      expect((await goals.listMine()).map((goal) => goal.title)).toEqual([
        'Plan a trip',
        'Run a 10k',
      ]);
    });

    test('a step with no place goes last', async () => {
      const { goal } = await userWithTrip();

      expect(camps(goal)).toEqual(['Pick dates', 'Book flights', 'Pack']);
    });

    test('a step placed at the current camp becomes the next camp', async () => {
      const { goals, goalId } = await userWithTrip();

      await goals.addStep(goalId, 'Ask for time off', 0);

      expect(camps(await only(goals))).toEqual([
        'Ask for time off',
        'Pick dates',
        'Book flights',
        'Pack',
      ]);
    });

    test('completing the current camp marks it done', async () => {
      const { goals, goal } = await userWithTrip();

      await goals.completeStep(stepId(goal, 'Pick dates'));

      expect(camps(await only(goals))).toEqual(['Pick dates ✓', 'Book flights', 'Pack']);
    });

    test('only the current camp can be completed', async () => {
      const { goals, goal } = await userWithTrip();

      await expect(goals.completeStep(stepId(goal, 'Pack'))).rejects.toThrow();
      expect(camps(await only(goals))).toEqual(['Pick dates', 'Book flights', 'Pack']);
    });

    test('a new step never goes below a done camp', async () => {
      const { goals, goalId, goal } = await userWithTrip();
      await goals.completeStep(stepId(goal, 'Pick dates'));

      await goals.addStep(goalId, 'Save money', 0);

      expect(camps(await only(goals))).toEqual([
        'Pick dates ✓',
        'Save money',
        'Book flights',
        'Pack',
      ]);
    });

    test('the goal is finished when every camp is done, and reopens if a camp is added', async () => {
      const goals = await harness.newUser();
      const created = await goals.create(TRIP);

      await goals.completeStep(stepId(created, 'Pick dates'));
      expect((await only(goals)).completedAt).toBeInstanceOf(Date);

      await goals.addStep(created.id, 'Share photos');
      expect((await only(goals)).completedAt).toBeNull();
    });

    test('a camp can move higher or lower, swapping with its neighbour', async () => {
      const { goals, goal } = await userWithTrip();

      await goals.moveStep(stepId(goal, 'Pick dates'), 'higher');
      expect(camps(await only(goals))).toEqual(['Book flights', 'Pick dates', 'Pack']);

      await goals.moveStep(stepId(goal, 'Pack'), 'lower');
      expect(camps(await only(goals))).toEqual(['Book flights', 'Pack', 'Pick dates']);
    });

    test('a camp cannot move below the current camp', async () => {
      const { goals, goal } = await userWithTrip();
      await goals.completeStep(stepId(goal, 'Pick dates'));

      await expect(goals.moveStep(stepId(goal, 'Book flights'), 'lower')).rejects.toThrow();
      await expect(goals.moveStep(stepId(goal, 'Pick dates'), 'higher')).rejects.toThrow();
      expect(camps(await only(goals))).toEqual(['Pick dates ✓', 'Book flights', 'Pack']);
    });

    test('a camp to do can be removed, but not a done one or the only one', async () => {
      const { goals, goal } = await userWithTrip();
      await goals.completeStep(stepId(goal, 'Pick dates'));

      await goals.removeStep(stepId(goal, 'Book flights'));
      await expect(goals.removeStep(stepId(goal, 'Pick dates'))).rejects.toThrow();
      expect(camps(await only(goals))).toEqual(['Pick dates ✓', 'Pack']);

      const single = await goals.create({ ...TRIP, title: 'Run a 10k', firstStep: 'Buy shoes' });
      await expect(goals.removeStep(stepId(single, 'Buy shoes'))).rejects.toThrow();
    });

    test("another user's goals are never listed", async () => {
      const mine = await harness.newUser();
      const theirs = await harness.newUser();
      await theirs.create(TRIP);

      expect(await mine.listMine()).toEqual([]);
    });

    test("another user's goal cannot be changed", async () => {
      const mine = await harness.newUser();
      const { goals: theirs, goalId, goal } = await userWithTrip();
      const firstStep = stepId(goal, 'Pick dates');

      await expect(mine.addStep(goalId, 'Sneaky')).rejects.toThrow();
      await expect(mine.completeStep(firstStep)).rejects.toThrow();
      await expect(mine.moveStep(firstStep, 'higher')).rejects.toThrow();
      await expect(mine.removeStep(firstStep)).rejects.toThrow();
      expect(camps(await only(theirs))).toEqual(['Pick dates', 'Book flights', 'Pack']);
    });

    test('renaming and re-sharing a goal keeps its camps', async () => {
      const { goals, goalId, goal } = await userWithTrip();

      await goals.update(goalId, { title: 'Plan a summer trip', shared: false });

      expect(await only(goals)).toEqual({ ...goal, title: 'Plan a summer trip', shared: false });
    });

    test('an edit leaves out fields unchanged', async () => {
      const { goals, goalId, goal } = await userWithTrip();

      await goals.update(goalId, { shared: false });

      expect(await only(goals)).toEqual({ ...goal, shared: false });
    });

    test('renaming a goal to a blank title is refused and changes nothing', async () => {
      const { goals, goalId, goal } = await userWithTrip();

      await expect(goals.update(goalId, { title: '  ', shared: false })).rejects.toThrow();
      expect(await only(goals)).toEqual(goal);
    });

    test('a removed goal is no longer listed, and other goals stay', async () => {
      const { goals, goalId } = await userWithTrip();
      const kept = await goals.create({ ...TRIP, title: 'Run a 10k', firstStep: 'Buy shoes' });

      await goals.remove(goalId);

      expect(await goals.listMine()).toEqual([kept]);
    });

    test('removing a goal that is already gone fails', async () => {
      const { goals, goalId } = await userWithTrip();
      await goals.remove(goalId);

      await expect(goals.remove(goalId)).rejects.toThrow();
    });

    test("another user's goal cannot be renamed or removed", async () => {
      const mine = await harness.newUser();
      const { goals: theirs, goalId, goal } = await userWithTrip();

      await expect(mine.update(goalId, { title: 'Hijacked' })).rejects.toThrow();
      await expect(mine.remove(goalId)).rejects.toThrow();
      expect(await only(theirs)).toEqual(goal);
    });

    test('a camp can be renamed, keeping its place and done state', async () => {
      const { goals, goal } = await userWithTrip();
      await goals.completeStep(stepId(goal, 'Pick dates'));

      await goals.renameStep(stepId(goal, 'Pick dates'), 'Pick dates in June');
      await goals.renameStep(stepId(goal, 'Pack'), 'Pack light');

      expect(camps(await only(goals))).toEqual([
        'Pick dates in June ✓',
        'Book flights',
        'Pack light',
      ]);
    });

    test('renaming a camp to a blank name is refused and changes nothing', async () => {
      const { goals, goal } = await userWithTrip();

      await expect(goals.renameStep(stepId(goal, 'Pack'), '  ')).rejects.toThrow();
      expect(camps(await only(goals))).toEqual(['Pick dates', 'Book flights', 'Pack']);
    });

    test("another user's camp cannot be renamed", async () => {
      const mine = await harness.newUser();
      const { goals: theirs, goal } = await userWithTrip();

      await expect(mine.renameStep(stepId(goal, 'Pack'), 'Hijacked')).rejects.toThrow();
      expect(await only(theirs)).toEqual(goal);
    });

    test('without a partner, there are no partner goals to show', async () => {
      const goals = await harness.newUser();

      expect(await goals.listPartnerGoals()).toEqual({ goals: [], privateCount: 0 });
    });

    test("a partner's shared goals are listed with their camps, and private ones only counted", async () => {
      const [mine, partners] = await harness.newPartners();
      const trip = await partners.create(TRIP);
      await partners.addStep(trip.id, 'Pack');
      await partners.create({ ...TRIP, title: 'Run a 10k', firstStep: 'Buy shoes' });
      await partners.create({ ...TRIP, title: 'Write a will', shared: false });
      await partners.create({ ...TRIP, title: 'Learn Welsh', shared: false });

      const { goals, privateCount } = await mine.listPartnerGoals();

      expect(goals.map((goal) => goal.title)).toEqual(['Plan a trip', 'Run a 10k']);
      expect(camps(goals[0])).toEqual(['Pick dates', 'Pack']);
      expect(privateCount).toBe(2);
      expect(await mine.listMine()).toEqual([]);
    });

    test("the user's own goals are not partner goals", async () => {
      const [mine] = await harness.newPartners();
      await mine.create(TRIP);

      expect(await mine.listPartnerGoals()).toEqual({ goals: [], privateCount: 0 });
    });

    test("a partner's shared goal can be seen but not changed", async () => {
      const [mine, partners] = await harness.newPartners();
      const trip = await partners.create(TRIP);
      const firstStep = stepId(trip, 'Pick dates');

      await expect(mine.addStep(trip.id, 'Sneaky')).rejects.toThrow();
      await expect(mine.completeStep(firstStep)).rejects.toThrow();
      await expect(mine.renameStep(firstStep, 'Hijacked')).rejects.toThrow();
      await expect(mine.removeStep(firstStep)).rejects.toThrow();
      await expect(mine.update(trip.id, { title: 'Hijacked' })).rejects.toThrow();
      await expect(mine.remove(trip.id)).rejects.toThrow();
      expect(await only(partners)).toEqual(trip);
    });
  });
}
