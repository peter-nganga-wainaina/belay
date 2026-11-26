import { router, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { FormError } from '@/components/FormScreen';
import { GoalTag } from '@/components/GoalTag';
import { Icon } from '@/components/Icon';
import { Mountain } from '@/components/Mountain';
import { PressButton } from '@/components/PressButton';
import { Screen } from '@/components/Screen';
import { currentCampIndex } from '@/goals/camps';
import { useGoals } from '@/goals/useGoals';
import { useTheme } from '@/theme/useTheme';

export default function GoalScreen() {
  const palette = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const goals = useGoals();

  if (goals.isError) {
    return (
      <Screen title="Goal">
        <FormError message="Couldn't load your goal. Check your connection and try again." />
        <PressButton label="Try again" variant="ghost" onPress={() => goals.refetch()} />
      </Screen>
    );
  }

  if (!goals.data) {
    return (
      <Screen title="Goal">
        <ActivityIndicator accessibilityLabel="Loading" color={palette.accent} />
      </Screen>
    );
  }

  const goal = goals.data.find((g) => g.id === id);
  if (!goal) {
    return (
      <Screen title="Goal">
        <BackToGoals />
        <AppText muted>This goal isn&apos;t here any more.</AppText>
      </Screen>
    );
  }

  const doneCount = currentCampIndex(goal.steps);
  return (
    <Screen title={goal.title} above={<BackToGoals />}>
      <View style={styles.climbRow}>
        <AppText muted size={14}>
          Your climb · {doneCount} of {goal.steps.length} camps
        </AppText>
        <GoalTag shared={goal.shared} />
      </View>
      <Mountain
        steps={goal.steps}
        seed={goal.seed}
        onCampPress={(stepId) =>
          router.push({ pathname: '/camp', params: { goalId: goal.id, stepId } })
        }
      />
      <PressButton
        label="Add a camp"
        variant="ghost"
        onPress={() => router.push({ pathname: '/add', params: { kind: 'step', goal: goal.id } })}
      />
      <PressButton
        label="Edit goal"
        variant="ghost"
        onPress={() => router.push({ pathname: '/edit-goal', params: { id: goal.id } })}
      />
    </Screen>
  );
}

function BackToGoals() {
  const palette = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Back to goals"
      onPress={() => (router.canGoBack() ? router.back() : router.replace('/goals'))}
      style={styles.back}
    >
      <Icon name="back" color={palette.accent} size={20} />
      <AppText weight="semibold" size={15} style={{ color: palette.accent }}>
        Goals
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  back: { flexDirection: 'row', alignItems: 'center', gap: 2, minHeight: 44 },
  climbRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
