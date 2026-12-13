// What Belay's Claude connector offers. Each tool reads or changes things through the app's own
// repositories, so Claude and the app always agree; nothing here knows about MCP or HTTP.

import { type z } from 'zod';

import { type GoalsRepository } from '@/goals/Goal';
import { type HabitsRepository } from '@/habits/Habit';
import { type ProfileRepository } from '@/profile/Profile';
import { type StreakService } from '@/streaks/Streak';
import { type TasksRepository } from '@/tasks/Task';
import { type PartnerDayRepository } from '@/together/PartnerDay';
import { type TogetherRepository } from '@/together/Together';

/** The user's things, as the signed-in user sees them. */
export type ConnectorSources = {
  goals: GoalsRepository;
  habits: HabitsRepository;
  partnerDay: PartnerDayRepository;
  profile: ProfileRepository;
  streaks: StreakService;
  tasks: TasksRepository;
  together: TogetherRepository;
};

export type ConnectorTool<Input extends z.ZodObject = z.ZodObject, Output = unknown> = {
  /** What Claude calls it: lower case with underscores. */
  name: string;
  /** What people see in Claude's list of tools. */
  title: string;
  /** Tells Claude when to use it. */
  description: string;
  input: Input;
  /** Whether it changes anything. Claude shows reading and changing tools apart. */
  changes: boolean;
  run(input: z.infer<Input>, sources: ConnectorSources, now: Date): Promise<Output>;
};

/** Keeps each tool's own input and output types. */
export function defineTool<Input extends z.ZodObject, Output>(
  tool: ConnectorTool<Input, Output>,
): ConnectorTool<Input, Output> {
  return tool;
}
