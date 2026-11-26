import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { FormError } from '@/components/FormScreen';
import { PressButton } from '@/components/PressButton';
import { Screen } from '@/components/Screen';
import { TextField } from '@/components/TextField';
import { ToggleRow } from '@/components/ToggleRow';
import { type Goal } from '@/goals/Goal';
import { useDeleteGoal, useGoals, useUpdateGoal } from '@/goals/useGoals';
import { useTheme } from '@/theme/useTheme';

const TITLE = 'Edit goal';

/** Rename a goal, change its sharing, or delete it after asking. Opened from its mountain. */
export default function EditGoalSheet() {
  const palette = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const goals = useGoals();

  if (goals.isError) {
    return (
      <Screen title={TITLE}>
        <FormError message="Couldn't load your goal. Check your connection and try again." />
      </Screen>
    );
  }
  if (!goals.data) {
    return (
      <Screen title={TITLE}>
        <ActivityIndicator accessibilityLabel="Loading" color={palette.accent} />
      </Screen>
    );
  }

  const goal = goals.data.find((candidate) => candidate.id === id);
  if (!goal) {
    return (
      <Screen title={TITLE}>
        <AppText muted>This goal isn&apos;t here any more.</AppText>
      </Screen>
    );
  }
  return <EditGoalForm goal={goal} />;
}

// A separate component so the fields start from the goal once it has loaded.
function EditGoalForm({ goal }: { goal: Goal }) {
  const update = useUpdateGoal();
  const remove = useDeleteGoal();
  const [title, setTitle] = useState(goal.title);
  const [shared, setShared] = useState(goal.shared);
  // Deleting a goal loses its whole climb, so it asks first (an inline question, because
  // system alerts don't show on the web).
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const close = () => (router.canGoBack() ? router.back() : router.replace(`/goals/${goal.id}`));
  // The goal's mountain is gone, so go back to the list instead.
  const showGoals = () =>
    router.canGoBack() ? router.dismissTo('/goals') : router.replace('/goals');
  const isBusy = update.isPending || remove.isPending;

  return (
    <Screen title={TITLE}>
      <TextField label="Goal name" value={title} onChangeText={setTitle} returnKeyType="done" />
      <ToggleRow label="Share with your partner" value={shared} onChange={setShared} />
      {update.isError || remove.isError ? (
        <FormError message="That didn't save. Check your connection and try again." />
      ) : null}
      <PressButton
        label="Save changes"
        disabled={isBusy || title.trim().length === 0}
        onPress={() =>
          update.mutate(
            { goalId: goal.id, changes: { title: title.trim(), shared } },
            { onSuccess: close },
          )
        }
      />
      {isConfirmingDelete ? (
        <View style={styles.confirm}>
          <AppText weight="semibold">
            Delete “{goal.title}” and{' '}
            {goal.steps.length === 1 ? 'its camp' : `all ${goal.steps.length} camps`}? This
            can&apos;t be undone.
          </AppText>
          <PressButton
            label="Yes, delete it"
            disabled={isBusy}
            onPress={() => remove.mutate(goal.id, { onSuccess: showGoals })}
          />
          <PressButton
            label="Keep it"
            variant="ghost"
            disabled={isBusy}
            onPress={() => setIsConfirmingDelete(false)}
          />
        </View>
      ) : (
        <PressButton
          label="Delete goal"
          variant="ghost"
          disabled={isBusy}
          onPress={() => setIsConfirmingDelete(true)}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  confirm: { gap: 10 },
});
