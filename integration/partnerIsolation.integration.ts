// The seam between partnerships and each repository: once paired, Row Level Security lets a user
// read their partner's shared things, so every "mine" query must still return only the user's own.

import { type SupabaseClient } from '@supabase/supabase-js';

import { SupabaseGoalsRepository } from '@/goals/SupabaseGoalsRepository';
import { SupabaseHabitsRepository } from '@/habits/SupabaseHabitsRepository';
import { SupabasePartnershipRepository } from '@/partnership/SupabasePartnershipRepository';
import { SupabaseProfileRepository } from '@/profile/SupabaseProfileRepository';
import { SupabaseTasksRepository } from '@/tasks/SupabaseTasksRepository';
import { localDate } from '@/time/localDate';

import { newSignedInClient } from './localSupabase';

let alex: SupabaseClient;

beforeAll(async () => {
  alex = await newSignedInClient({ name: 'Alex', timeZone: 'UTC' });
  const sam = await newSignedInClient({ name: 'Sam', timeZone: 'UTC' });
  const invite = await new SupabasePartnershipRepository(alex).createInvite();
  if (invite.status !== 'inviting') throw new Error('Expected an invite');
  await new SupabasePartnershipRepository(sam).join(invite.code);

  // Sam's shared things, all readable by Alex now.
  await new SupabaseGoalsRepository(sam).create({
    title: 'Sam’s goal',
    shared: true,
    firstStep: 'Start',
  });
  const habit = await new SupabaseHabitsRepository(sam).add({
    title: 'Sam’s habit',
    minutes: null,
    remindAt: '08:00',
    shared: true,
    timesPerWeek: null,
  });
  await new SupabaseHabitsRepository(sam).setDoneOn(habit.id, localDate(new Date(), 'UTC'), true);
  await new SupabaseTasksRepository(sam).add({ title: 'Sam’s to-do', dueDate: null, shared: true });
});

test("the user's profile is their own, not their partner's", async () => {
  expect(await new SupabaseProfileRepository(alex).getMine()).toMatchObject({ name: 'Alex' });
});

test("the partner's shared goals are not listed as the user's", async () => {
  expect(await new SupabaseGoalsRepository(alex).listMine()).toEqual([]);
});

test("the partner's shared habits and their logs are not the user's", async () => {
  const habits = new SupabaseHabitsRepository(alex);

  expect(await habits.listActive()).toEqual([]);
  expect(await habits.listLogsSince(localDate(new Date(), 'UTC'))).toEqual([]);
});

test("the partner's shared to-dos are not the user's", async () => {
  expect(await new SupabaseTasksRepository(alex).listOpenOrDoneSince(new Date(0))).toEqual([]);
});
