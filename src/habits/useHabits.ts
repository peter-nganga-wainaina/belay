import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useSignedInUser } from '@/auth/useSignedInUser';
import { useServices } from '@/services/ServicesContext';
import { streakKey } from '@/streaks/useStreak';
import { xpKey } from '@/xp/useXp';
import { type LocalDate, weekStart } from '@/time/localDate';

import { type Habit, type HabitChanges, type HabitLog, type NewHabit } from './Habit';

const habitsKey = (userId: string) => ['habits', userId] as const;

/** Active habits and their logs from the Monday of this week on, for weekly progress. */
export function useHabitsForDay(today: LocalDate | undefined) {
  const { habits } = useServices();
  const { id } = useSignedInUser();
  return useQuery({
    queryKey: [...habitsKey(id), today],
    queryFn: async () => {
      const [active, logs] = await Promise.all([
        habits.listActive(),
        habits.listLogsSince(weekStart(today!)),
      ]);
      return { habits: active, logs };
    },
    // The day can't be worked out until the profile's time zone has loaded.
    enabled: today !== undefined,
  });
}

export function useAddHabit() {
  const { habits } = useServices();
  const { id } = useSignedInUser();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (habit: NewHabit) => habits.add(habit),
    // A new habit is one more to finish today, so the streak changes too.
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: habitsKey(id) }),
        queryClient.invalidateQueries({ queryKey: streakKey(id) }),
      ]),
  });
}

type HabitsForDay = { habits: Habit[]; logs: HabitLog[] };

/** Marks a habit done or not done on a day, updating the screen before the server answers. */
export function useSetHabitDone() {
  const { habits } = useServices();
  const { id } = useSignedInUser();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ habitId, day, isDone }: { habitId: string; day: LocalDate; isDone: boolean }) =>
      habits.setDoneOn(habitId, day, isDone),
    onMutate: async ({ habitId, day, isDone }) => {
      await queryClient.cancelQueries({ queryKey: habitsKey(id) });
      const previous = queryClient.getQueriesData<HabitsForDay>({ queryKey: habitsKey(id) });
      queryClient.setQueriesData<HabitsForDay>({ queryKey: habitsKey(id) }, (current) => {
        if (!current) return current;
        const others = current.logs.filter((log) => !(log.habitId === habitId && log.day === day));
        return { ...current, logs: isDone ? [...others, { habitId, day }] : others };
      });
      return { previous };
    },
    onError: (_error, _variables, context) => {
      context?.previous.forEach(([key, data]) => queryClient.setQueryData(key, data));
    },
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: habitsKey(id) }),
        queryClient.invalidateQueries({ queryKey: streakKey(id) }),
        queryClient.invalidateQueries({ queryKey: xpKey(id) }),
      ]),
  });
}

export function useUpdateHabit() {
  const { habits } = useServices();
  const { id } = useSignedInUser();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ habitId, changes }: { habitId: string; changes: HabitChanges }) =>
      habits.update(habitId, changes),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: habitsKey(id) }),
  });
}

/** Takes a habit off Today. It stops counting towards today's streak, so that changes too. */
export function useArchiveHabit() {
  const { habits } = useServices();
  const { id } = useSignedInUser();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (habitId: string) => habits.archive(habitId),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: habitsKey(id) }),
        queryClient.invalidateQueries({ queryKey: streakKey(id) }),
      ]),
  });
}
