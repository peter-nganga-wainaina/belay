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
import { type Goal } from '@/goals/Goal';
import { useGoals, usePartnerGoals } from '@/goals/useGoals';
import { usePartnership } from '@/partnership/usePartnership';
import { useTheme } from '@/theme/useTheme';

export default function GoalScreen() {
  const { id, owner } = useLocalSearchParams<{ id: string; owner?: string }>();
  return owner === 'partner' ? <PartnerGoalScreen id={id} /> : <MyGoalScreen id={id} />;
}

function MyGoalScreen({ id }: { id: string }) {
  const goals = useGoals();
  const goal = goals.data?.find((g) => g.id === id);
  return (
    <Loaded query={goals} goal={goal}>
      {goal ? (
        <Screen title={goal.title} above={<BackToGoals />}>
          <ClimbRow goal={goal} whose="Your climb" />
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
            onPress={() =>
              router.push({ pathname: '/add', params: { kind: 'step', goal: goal.id } })
            }
          />
          <PressButton
            label="Edit goal"
            variant="ghost"
            onPress={() => router.push({ pathname: '/edit-goal', params: { id: goal.id } })}
          />
        </Screen>
      ) : null}
    </Loaded>
  );
}

/** The partner's shared goal, to look at: no camp sheet, no adding or editing. */
function PartnerGoalScreen({ id }: { id: string }) {
  const partnerGoals = usePartnerGoals();
  const partnership = usePartnership();
  const goal = partnerGoals.data?.goals.find((g) => g.id === id);
  const name = partnership.data?.status === 'partnered' ? partnership.data.partner.name : null;
  return (
    <Loaded query={partnerGoals} goal={goal}>
      {goal ? (
        <Screen title={goal.title} above={<BackToGoals />}>
          <ClimbRow goal={goal} whose={name ? `${name}'s climb` : "Your partner's climb"} />
          <Mountain steps={goal.steps} seed={goal.seed} />
        </Screen>
      ) : null}
    </Loaded>
  );
}

type LoadedProps = {
  query: { isError: boolean; data: unknown; refetch: () => unknown };
  goal: Goal | undefined;
  children: React.ReactNode;
};

/** Shows loading, a failed load, or a goal that has gone, before the goal itself. */
function Loaded({ query, goal, children }: LoadedProps) {
  const palette = useTheme();
  if (query.isError) {
    return (
      <Screen title="Goal">
        <FormError message="Couldn't load the goal. Check your connection and try again." />
        <PressButton label="Try again" variant="ghost" onPress={() => query.refetch()} />
      </Screen>
    );
  }
  if (!query.data) {
    return (
      <Screen title="Goal">
        <ActivityIndicator accessibilityLabel="Loading" color={palette.accent} />
      </Screen>
    );
  }
  if (!goal) {
    return (
      <Screen title="Goal">
        <BackToGoals />
        <AppText muted>This goal isn&apos;t here any more.</AppText>
      </Screen>
    );
  }
  return <>{children}</>;
}

function ClimbRow({ goal, whose }: { goal: Goal; whose: string }) {
  return (
    <View style={styles.climbRow}>
      <AppText muted size={14}>
        {whose} · {currentCampIndex(goal.steps)} of {goal.steps.length} camps
      </AppText>
      <GoalTag shared={goal.shared} />
    </View>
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
