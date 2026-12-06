import { type HabitsRepository } from '@/habits/Habit';
import { type TasksRepository } from '@/tasks/Task';
import { localDate, startOfLocalDay, weekStart } from '@/time/localDate';

import { type PartnerDay, type PartnerDayRepository } from './PartnerDay';

type Partner = {
  name: string;
  timeZone: string;
  habits: HabitsRepository;
  tasks: TasksRepository;
};

/**
 * Reads the partner's day from the fake habit and to-do stores as they would see it themselves,
 * then keeps only what's shared, as Row Level Security does.
 */
export class FakePartnerDayRepository implements PartnerDayRepository {
  constructor(private readonly partner: () => Promise<Partner | null>) {}

  async load(now: Date): Promise<PartnerDay | null> {
    const partner = await this.partner();
    if (!partner) return null;
    const { name, timeZone } = partner;
    const today = localDate(now, timeZone);
    const habits = (await partner.habits.listActive()).filter((habit) => habit.shared);
    const sharedIds = new Set(habits.map((habit) => habit.id));
    const logs = (await partner.habits.listLogsSince(weekStart(today))).filter((log) =>
      sharedIds.has(log.habitId),
    );
    const tasks = (await partner.tasks.listOpenOrDoneSince(startOfLocalDay(now, timeZone))).filter(
      (task) => task.shared,
    );
    return { name, timeZone, habits, logs, tasks };
  }
}
