import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { campEvent } from '@/calendar/calendarEvents';
import { useAddToCalendar } from '@/calendar/useAddToCalendar';
import { useCelebrate } from '@/celebrations/Celebration';
import { finishesTheGoal } from '@/celebrations/milestones';
import { AppText } from '@/components/AppText';
import { FormError } from '@/components/FormScreen';
import { PressButton } from '@/components/PressButton';
import { Screen } from '@/components/Screen';
import { TextField } from '@/components/TextField';
import { canMove, canRemove, currentCampIndex } from '@/goals/camps';
import {
  useCompleteGoalStep,
  useGoals,
  useMoveGoalStep,
  useRemoveGoalStep,
  useRenameGoalStep,
} from '@/goals/useGoals';
import { useProfile } from '@/profile/useProfile';

/** One camp on a goal's mountain: finish it, rename it, or change where it sits on the climb. */
export default function CampSheet() {
  const { goalId, stepId } = useLocalSearchParams<{ goalId: string; stepId: string }>();
  const goals = useGoals();
  const complete = useCompleteGoalStep();
  const move = useMoveGoalStep();
  const remove = useRemoveGoalStep();
  const rename = useRenameGoalStep();
  const calendar = useAddToCalendar();
  const celebrate = useCelebrate();
  const timeZone = useProfile().data?.timeZone;
  // The new name while renaming; null when the rename field is closed.
  const [newName, setNewName] = useState<string | null>(null);

  const goal = goals.data?.find((g) => g.id === goalId);
  const index = goal?.steps.findIndex((step) => step.id === stepId) ?? -1;
  const step = goal?.steps[index];
  if (!goal || !step) {
    return (
      <Screen title="Camp">
        <AppText muted>{goals.isPending ? 'Loading…' : "This camp isn't here any more."}</AppText>
      </Screen>
    );
  }

  const close = () => (router.canGoBack() ? router.back() : router.replace(`/goals/${goal.id}`));
  const current = currentCampIndex(goal.steps);
  const isBusy = complete.isPending || move.isPending || remove.isPending || rename.isPending;
  const previous = goal.steps[index - 1];

  return (
    <Screen title={step.title}>
      <AppText muted size={14} style={styles.where}>
        {goal.title} · Camp {index + 1} of {goal.steps.length}
      </AppText>
      {step.doneAt ? <AppText muted>Done. Nice.</AppText> : null}
      {index === current ? (
        <PressButton
          label="I did it"
          variant="flame"
          disabled={isBusy}
          onPress={() => {
            const isSummit = finishesTheGoal(goal, step.id);
            complete.mutate(step.id, {
              onSuccess: () => {
                if (isSummit) {
                  router.replace({ pathname: '/summit', params: { goalId: goal.id } });
                  return;
                }
                // The sheet sits above the celebration, so it plays once the sheet has gone.
                close();
                celebrate();
              },
            });
          }}
        />
      ) : null}
      {index > current && previous ? (
        <AppText muted>Unlocks after “{previous.title}”. One step at a time.</AppText>
      ) : null}
      {step.doneAt === null && calendar.isAvailable && timeZone ? (
        <PressButton
          label="Block time in calendar"
          variant="ghost"
          onPress={() => calendar.add(campEvent(step, goal, { now: new Date(), timeZone }))}
        />
      ) : null}
      {step.doneAt === null ? (
        <View style={styles.order}>
          <AppText weight="semibold" size={14}>
            Order
          </AppText>
          <View style={styles.orderButtons}>
            <View style={styles.half}>
              <PressButton
                label="Move lower"
                variant="ghost"
                disabled={isBusy || !canMove(goal.steps, index, 'lower')}
                onPress={() => move.mutate({ stepId: step.id, direction: 'lower' })}
              />
            </View>
            <View style={styles.half}>
              <PressButton
                label="Move higher"
                variant="ghost"
                disabled={isBusy || !canMove(goal.steps, index, 'higher')}
                onPress={() => move.mutate({ stepId: step.id, direction: 'higher' })}
              />
            </View>
          </View>
          {canRemove(goal.steps, index) ? (
            <PressButton
              label="Remove this camp"
              variant="ghost"
              disabled={isBusy}
              onPress={() => remove.mutate(step.id, { onSuccess: close })}
            />
          ) : null}
        </View>
      ) : null}
      {newName === null ? (
        <PressButton
          label="Rename camp"
          variant="ghost"
          disabled={isBusy}
          onPress={() => setNewName(step.title)}
        />
      ) : (
        <View style={styles.order}>
          <TextField
            label="Camp name"
            value={newName}
            onChangeText={setNewName}
            returnKeyType="done"
          />
          <View style={styles.orderButtons}>
            <View style={styles.half}>
              <PressButton
                label="Save name"
                disabled={isBusy || newName.trim().length === 0}
                onPress={() =>
                  rename.mutate(
                    { stepId: step.id, title: newName.trim() },
                    { onSuccess: () => setNewName(null) },
                  )
                }
              />
            </View>
            <View style={styles.half}>
              <PressButton
                label="Cancel"
                variant="ghost"
                disabled={isBusy}
                onPress={() => setNewName(null)}
              />
            </View>
          </View>
        </View>
      )}
      {complete.isError || move.isError || remove.isError || rename.isError ? (
        <FormError message="That change didn't save. Check your connection and try again." />
      ) : null}
      {calendar.didFail ? <FormError message="Couldn't open your calendar. Try again." /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  where: { marginTop: -10 },
  order: { gap: 10 },
  orderButtons: { flexDirection: 'row', gap: 10 },
  half: { flex: 1 },
});
