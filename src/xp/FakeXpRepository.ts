import { type GoalsRepository } from '@/goals/Goal';
import { type HabitsRepository } from '@/habits/Habit';
import { type TasksRepository } from '@/tasks/Task';

import { FakeFreezeStore } from './FakeFreezeStore';
import {
  FREEZE_COST,
  type FreezePurchase,
  MAX_FREEZES_HELD,
  XP_PER_COMPLETION,
  type XpRepository,
  type XpWallet,
} from './Xp';

// Earlier than any tick or to-do, to count all of them.
const THE_BEGINNING = '0001-01-01';

type Sources = {
  habits: HabitsRepository;
  tasks: TasksRepository;
  goals: GoalsRepository;
  /** The signed-in user's freezes are theirs in this store; a store of their own if left out. */
  freezes?: { store: FakeFreezeStore; userId: () => Promise<string> };
};

/** Counts what's done in the user's fake repositories, as my_xp() counts the tables. */
export class FakeXpRepository implements XpRepository {
  private readonly freezes: NonNullable<Sources['freezes']>;

  constructor(private readonly sources: Sources) {
    this.freezes = sources.freezes ?? { store: new FakeFreezeStore(), userId: async () => 'me' };
  }

  async getMine(): Promise<number> {
    const ticks = await this.sources.habits.listLogsSince(THE_BEGINNING);
    const tasks = await this.sources.tasks.listOpenOrDoneSince(new Date(0));
    const steps = (await this.sources.goals.listMine()).flatMap((goal) => goal.steps);
    const doneCount =
      ticks.length +
      tasks.filter((task) => task.doneAt !== null).length +
      steps.filter((step) => step.doneAt !== null).length;
    return doneCount * XP_PER_COMPLETION;
  }

  async getWallet(): Promise<XpWallet> {
    const earned = await this.getMine();
    const freezes = this.freezes.store.listFor(await this.freezes.userId());
    const spent = freezes.reduce((total, freeze) => total + freeze.xpCost, 0);
    return {
      earned,
      spent,
      balance: Math.max(0, earned - spent),
      freezesHeld: freezes.filter((freeze) => freeze.usedOn === null).length,
    };
  }

  async buyFreeze(): Promise<FreezePurchase> {
    const wallet = await this.getWallet();
    if (wallet.freezesHeld >= MAX_FREEZES_HELD) return { status: 'full', wallet };
    if (wallet.balance < FREEZE_COST) return { status: 'short', wallet };
    this.freezes.store.add(await this.freezes.userId(), FREEZE_COST);
    return { status: 'bought', wallet: await this.getWallet() };
  }
}
