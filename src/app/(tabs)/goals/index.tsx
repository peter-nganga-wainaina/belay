import { router } from 'expo-router';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { FormError } from '@/components/FormScreen';
import { GoalTag } from '@/components/GoalTag';
import { PressButton } from '@/components/PressButton';
import { Screen } from '@/components/Screen';
import { StepSegments } from '@/components/StepSegments';
import { type Goal } from '@/goals/Goal';
import { goalSummary } from '@/goals/goalViews';
import { useGoals } from '@/goals/useGoals';
import { useTheme } from '@/theme/useTheme';

export default function GoalsScreen() {
  const palette = useTheme();
  const goals = useGoals();

  if (goals.isError) {
    return (
      <Screen title="Goals">
        <FormError message="Couldn't load your goals. Check your connection and try again." />
        <PressButton label="Try again" variant="ghost" onPress={() => goals.refetch()} />
      </Screen>
    );
  }

  if (!goals.data) {
    return (
      <Screen title="Goals">
        <ActivityIndicator accessibilityLabel="Loading" color={palette.accent} />
      </Screen>
    );
  }

  return (
    <Screen title="Goals" subtitle="Your climbs, one camp at a time.">
      {goals.data.length === 0 ? (
        <AppText muted>No goals yet. What would you like to work towards?</AppText>
      ) : null}
      {goals.data.map((goal) => (
        <GoalCard key={goal.id} goal={goal} />
      ))}
      <PressButton
        label="New goal"
        variant="ghost"
        onPress={() => router.push({ pathname: '/add', params: { kind: 'goal' } })}
      />
    </Screen>
  );
}

function GoalCard({ goal }: { goal: Goal }) {
  const palette = useTheme();
  const { doneCount, total, next } = goalSummary(goal);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Goal: ${goal.title}`}
      onPress={() => router.push(`/goals/${goal.id}`)}
      style={[styles.card, { borderColor: palette.line, borderBottomWidth: 6 }]}
    >
      <View style={styles.titleRow}>
        <AppText weight="bold" size={17} style={styles.title}>
          {goal.title}
        </AppText>
        <GoalTag shared={goal.shared} />
      </View>
      <StepSegments doneCount={doneCount} total={total} />
      <AppText muted size={14}>
        {next === null ? (
          <AppText weight="bold" size={14}>
            Finished. Amazing.
          </AppText>
        ) : (
          <>
            Next:{' '}
            <AppText weight="bold" size={14}>
              {next}
            </AppText>
          </>
        )}{' '}
        · {doneCount} of {total}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // The thicker bottom border stands in for the prototype's solid shadow, as on buttons.
  card: { borderWidth: 2, borderRadius: 22, padding: 16 },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  title: { flex: 1 },
});
