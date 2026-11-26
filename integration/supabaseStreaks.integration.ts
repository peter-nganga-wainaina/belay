import { SupabaseHabitsRepository } from '@/habits/SupabaseHabitsRepository';
import { SupabaseStreakService } from '@/streaks/SupabaseStreakService';
import { describeStreakContract } from '@/streaks/testing/streakContract';

import { newSignedInClient } from './localSupabase';

describeStreakContract('SupabaseStreakService', {
  newUser: async () => {
    const client = await newSignedInClient({ timeZone: 'UTC' });
    return {
      habits: new SupabaseHabitsRepository(client),
      streaks: new SupabaseStreakService(client),
    };
  },
});
