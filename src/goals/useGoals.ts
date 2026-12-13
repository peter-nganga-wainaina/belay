import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useSignedInUser } from '@/auth/useSignedInUser';
import { useServices } from '@/services/ServicesContext';
import { xpKey } from '@/xp/useXp';

import { type Direction } from './camps';
import { type Goal, type GoalChanges, type NewGoal } from './Goal';

const goalsKey = (userId: string) => ['goals', userId] as const;
export const partnerGoalsKey = (userId: string) => ['partner-goals', userId] as const;

export function useGoals() {
  const { goals } = useServices();
  const { id } = useSignedInUser();
  return useQuery({ queryKey: goalsKey(id), queryFn: () => goals.listMine() });
}

/** The partner's shared goals (read-only) and how many private ones they have. */
export function usePartnerGoals() {
  const { goals } = useServices();
  const { id } = useSignedInUser();
  return useQuery({ queryKey: partnerGoalsKey(id), queryFn: () => goals.listPartnerGoals() });
}

export function useCreateGoal() {
  const { goals } = useServices();
  const { id } = useSignedInUser();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (goal: NewGoal) => goals.create(goal),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: goalsKey(id) }),
  });
}

export function useAddGoalStep() {
  const { goals } = useServices();
  const { id } = useSignedInUser();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ goalId, title, atIndex }: { goalId: string; title: string; atIndex: number }) =>
      goals.addStep(goalId, title, atIndex),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: goalsKey(id) }),
  });
}

/** Marks a goal's current camp done, updating the screen before the server answers. */
export function useCompleteGoalStep() {
  const { goals } = useServices();
  const { id } = useSignedInUser();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (stepId: string) => goals.completeStep(stepId),
    onMutate: async (stepId) => {
      await queryClient.cancelQueries({ queryKey: goalsKey(id) });
      const previous = queryClient.getQueryData<Goal[]>(goalsKey(id));
      queryClient.setQueryData<Goal[]>(goalsKey(id), (current) =>
        current?.map((goal) => ({
          ...goal,
          steps: goal.steps.map((step) =>
            step.id === stepId ? { ...step, doneAt: step.doneAt ?? new Date() } : step,
          ),
        })),
      );
      return { previous };
    },
    onError: (_error, _stepId, context) => {
      queryClient.setQueryData(goalsKey(id), context?.previous);
    },
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: goalsKey(id) }),
        queryClient.invalidateQueries({ queryKey: xpKey(id) }),
      ]),
  });
}

export function useMoveGoalStep() {
  const { goals } = useServices();
  const { id } = useSignedInUser();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ stepId, direction }: { stepId: string; direction: Direction }) =>
      goals.moveStep(stepId, direction),
    onSettled: () => queryClient.invalidateQueries({ queryKey: goalsKey(id) }),
  });
}

export function useRemoveGoalStep() {
  const { goals } = useServices();
  const { id } = useSignedInUser();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (stepId: string) => goals.removeStep(stepId),
    onSettled: () => queryClient.invalidateQueries({ queryKey: goalsKey(id) }),
  });
}

export function useRenameGoalStep() {
  const { goals } = useServices();
  const { id } = useSignedInUser();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ stepId, title }: { stepId: string; title: string }) =>
      goals.renameStep(stepId, title),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: goalsKey(id) }),
  });
}

export function useUpdateGoal() {
  const { goals } = useServices();
  const { id } = useSignedInUser();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ goalId, changes }: { goalId: string; changes: GoalChanges }) =>
      goals.update(goalId, changes),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: goalsKey(id) }),
  });
}

export function useDeleteGoal() {
  const { goals } = useServices();
  const { id } = useSignedInUser();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (goalId: string) => goals.remove(goalId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: goalsKey(id) }),
  });
}
