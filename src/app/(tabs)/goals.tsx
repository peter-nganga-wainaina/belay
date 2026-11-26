import { router } from 'expo-router';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { FormError } from '@/components/FormScreen';
import { Icon } from '@/components/Icon';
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
    <View
      accessibilityLabel={`Goal: ${goal.title}`}
      style={[styles.card, { borderColor: palette.line, shadowColor: palette.line }]}
    >
      <View style={styles.titleRow}>
        <AppText weight="bold" size={17} style={styles.title}>
          {goal.title}
        </AppText>
        <View style={styles.tag}>
          <Icon name={goal.shared ? 'eye' : 'lock'} color={palette.muted} size={14} />
          <AppText muted weight="semibold" size={12}>
            {goal.shared ? 'Shared' : 'Private'}
          </AppText>
        </View>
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
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 2,
    borderRadius: 22,
    padding: 16,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  title: { flex: 1 },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 4 },
});
