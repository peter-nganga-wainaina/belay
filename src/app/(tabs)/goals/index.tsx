import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { EmptyState } from '@/components/EmptyState';
import { FormError } from '@/components/FormScreen';
import { GoalTag } from '@/components/GoalTag';
import { PressButton } from '@/components/PressButton';
import { Screen } from '@/components/Screen';
import { SegmentedControl } from '@/components/SegmentedControl';
import { StepSegments } from '@/components/StepSegments';
import { type Goal } from '@/goals/Goal';
import { goalSummary } from '@/goals/goalViews';
import { useGoals, usePartnerGoals } from '@/goals/useGoals';
import { usePartnership } from '@/partnership/usePartnership';
import { useTheme } from '@/theme/useTheme';

type GoalsView = 'mine' | 'partner';

const VIEWS = [
  { label: 'Mine', value: 'mine' },
  { label: "Partner's", value: 'partner' },
] as const;

export default function GoalsScreen() {
  const [view, setView] = useState<GoalsView>('mine');
  return (
    <Screen title="Goals" subtitle="Your climbs, one camp at a time.">
      <SegmentedControl segments={VIEWS} selected={view} onSelect={setView} />
      {view === 'mine' ? <MyGoals /> : <PartnerGoals />}
    </Screen>
  );
}

function MyGoals() {
  const palette = useTheme();
  const goals = useGoals();

  if (goals.isError) {
    return (
      <>
        <FormError message="Couldn't load your goals. Check your connection and try again." />
        <PressButton label="Try again" variant="ghost" onPress={() => goals.refetch()} />
      </>
    );
  }
  if (!goals.data) return <ActivityIndicator accessibilityLabel="Loading" color={palette.accent} />;
  const newGoal = () => router.push({ pathname: '/add', params: { kind: 'goal' } });

  return (
    <>
      {goals.data.length === 0 ? (
        <EmptyState
          icon="flag"
          title="No goals yet"
          message="What would you like to work towards? Climb it one camp at a time."
          action={{ label: 'New goal', onPress: newGoal }}
        />
      ) : (
        <>
          {goals.data.map((goal) => (
            <GoalCard key={goal.id} goal={goal} onPress={() => router.push(`/goals/${goal.id}`)} />
          ))}
          <PressButton label="New goal" variant="ghost" onPress={newGoal} />
        </>
      )}
    </>
  );
}

function PartnerGoals() {
  const palette = useTheme();
  const partnership = usePartnership();
  const partnerGoals = usePartnerGoals();

  if (partnership.isError || partnerGoals.isError) {
    return (
      <>
        <FormError message="Couldn't load your partner's goals. Check your connection and try again." />
        <PressButton
          label="Try again"
          variant="ghost"
          onPress={() => {
            void partnership.refetch();
            void partnerGoals.refetch();
          }}
        />
      </>
    );
  }
  if (!partnership.data || !partnerGoals.data) {
    return <ActivityIndicator accessibilityLabel="Loading" color={palette.accent} />;
  }
  if (partnership.data.status !== 'partnered') {
    return (
      <EmptyState
        icon="people"
        title="No partner yet"
        message="Pair with your partner in Settings to see their shared goals here."
        action={{ label: 'Go to Settings', onPress: () => router.push('/settings') }}
      />
    );
  }

  const name = partnership.data.partner.name;
  const { goals, privateCount } = partnerGoals.data;
  return (
    <>
      {goals.length === 0 ? (
        <EmptyState
          icon="eye"
          title="Nothing shared yet"
          message={`${name} hasn't shared any goals yet.`}
        />
      ) : null}
      {goals.map((goal) => (
        <GoalCard
          key={goal.id}
          goal={goal}
          onPress={() =>
            router.push({ pathname: '/goals/[id]', params: { id: goal.id, owner: 'partner' } })
          }
        />
      ))}
      {privateCount > 0 ? (
        <AppText muted>
          {privateCount === 1
            ? "1 private goal you can't see"
            : `${privateCount} private goals you can't see`}
        </AppText>
      ) : null}
    </>
  );
}

function GoalCard({ goal, onPress }: { goal: Goal; onPress: () => void }) {
  const palette = useTheme();
  const { doneCount, total, next } = goalSummary(goal);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Goal: ${goal.title}`}
      onPress={onPress}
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
