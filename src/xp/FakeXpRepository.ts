import { type GoalsRepository } from '@/goals/Goal';
import { type HabitsRepository } from '@/habits/Habit';
import { type TasksRepository } from '@/tasks/Task';

import { XP_PER_COMPLETION, type XpRepository } from './Xp';

// Earlier than any tick or to-do, to count all of them.
const THE_BEGINNING = '0001-01-01';

/** Counts what's done in the user's fake repositories, as my_xp() counts the tables. */
export class FakeXpRepository implements XpRepository {
  constructor(
    private readonly sources: {
      habits: HabitsRepository;
      tasks: TasksRepository;
      goals: GoalsRepository;
    },
  ) {}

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
}
