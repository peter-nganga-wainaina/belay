import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useSignedInUser } from '@/auth/useSignedInUser';
import { useServices } from '@/services/ServicesContext';
import { xpKey } from '@/xp/useXp';
import { startOfLocalDay } from '@/time/localDate';

import { type NewTask, type Task, type TaskChanges } from './Task';

const tasksKey = (userId: string) => ['tasks', userId] as const;

/** Open tasks, plus those checked off since the user's local midnight. */
export function useTodayTasks(timeZone: string | undefined) {
  const { tasks } = useServices();
  const { id } = useSignedInUser();
  return useQuery({
    queryKey: [...tasksKey(id), 'today', timeZone],
    queryFn: () => tasks.listOpenOrDoneSince(startOfLocalDay(new Date(), timeZone!)),
    // The day can't be worked out until the profile's time zone has loaded.
    enabled: timeZone !== undefined,
  });
}

export function useAddTask() {
  const { tasks } = useServices();
  const { id } = useSignedInUser();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (task: NewTask) => tasks.add(task),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: tasksKey(id) }),
  });
}

/** Checks a task off or reopens it, updating the screen before the server answers. */
export function useSetTaskDone() {
  const { tasks } = useServices();
  const { id } = useSignedInUser();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ taskId, isDone }: { taskId: string; isDone: boolean }) =>
      tasks.setDone(taskId, isDone),
    onMutate: async ({ taskId, isDone }) => {
      await queryClient.cancelQueries({ queryKey: tasksKey(id) });
      const previous = queryClient.getQueriesData<Task[]>({ queryKey: tasksKey(id) });
      queryClient.setQueriesData<Task[]>({ queryKey: tasksKey(id) }, (current) =>
        current?.map((task) =>
          task.id === taskId ? { ...task, doneAt: isDone ? new Date() : null } : task,
        ),
      );
      return { previous };
    },
    onError: (_error, _variables, context) => {
      // Put back what was there; the screen shows the failure.
      context?.previous.forEach(([key, data]) => queryClient.setQueryData(key, data));
    },
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: tasksKey(id) }),
        queryClient.invalidateQueries({ queryKey: xpKey(id) }),
      ]),
  });
}

export function useUpdateTask() {
  const { tasks } = useServices();
  const { id } = useSignedInUser();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ taskId, changes }: { taskId: string; changes: TaskChanges }) =>
      tasks.update(taskId, changes),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: tasksKey(id) }),
  });
}

export function useDeleteTask() {
  const { tasks } = useServices();
  const { id } = useSignedInUser();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (taskId: string) => tasks.remove(taskId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: tasksKey(id) }),
  });
}
