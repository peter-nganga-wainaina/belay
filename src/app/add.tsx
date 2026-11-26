import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator } from 'react-native';

import { AppText } from '@/components/AppText';
import { ChoiceChips } from '@/components/ChoiceChips';
import { DueDatePicker } from '@/components/DueDatePicker';
import { FormError } from '@/components/FormScreen';
import { PressButton } from '@/components/PressButton';
import { Screen } from '@/components/Screen';
import { SegmentedControl } from '@/components/SegmentedControl';
import { Stepper } from '@/components/Stepper';
import { TextField } from '@/components/TextField';
import { ToggleRow } from '@/components/ToggleRow';
import { openGoals, placementChoices } from '@/goals/goalViews';
import { useAddGoalStep, useCreateGoal, useGoals } from '@/goals/useGoals';
import { type TimeOfDay } from '@/habits/Habit';
import {
  DEFAULT_OTHER_MINUTES,
  DEFAULT_REMINDER_TIME,
  LENGTH_CHOICES,
  type LengthChoice,
  OTHER_LENGTH,
} from '@/habits/habitChoices';
import { useAddHabit } from '@/habits/useHabits';
import { useProfile } from '@/profile/useProfile';
import { type LocalDate } from '@/tasks/Task';
import { useAddTask } from '@/tasks/useTasks';
import { localDate } from '@/time/localDate';
import { stepLength, stepTime } from '@/time/timeOfDay';
import { useTheme } from '@/theme/useTheme';

type Kind = 'task' | 'habit' | 'step' | 'goal';

const KINDS: readonly { label: string; value: Kind }[] = [
  { label: 'To do', value: 'task' },
  { label: 'Habit', value: 'habit' },
  { label: 'Goal step', value: 'step' },
  { label: 'Goal', value: 'goal' },
];

const PLACEHOLDERS: Record<Kind, string> = {
  task: 'e.g. Call the insurance company',
  habit: 'e.g. Read for 20 minutes',
  step: 'e.g. Download the application form',
  goal: 'e.g. Run a 10k',
};

const BUTTON_LABELS: Record<Kind, string> = {
  task: 'Add to-do',
  habit: 'Add habit',
  step: 'Add step',
  goal: 'Add goal',
};

// As in the prototype, a goal saved without a first step still gets a camp to aim for.
const FALLBACK_FIRST_STEP = 'Decide the first step';

const isKind = (value: unknown): value is Kind => KINDS.some((kind) => kind.value === value);

export default function AddScreen() {
  const palette = useTheme();
  const params = useLocalSearchParams<{ kind?: string; goal?: string }>();
  const profile = useProfile();
  const goals = useGoals();
  const addTask = useAddTask();
  const addHabit = useAddHabit();
  const addStep = useAddGoalStep();
  const createGoal = useCreateGoal();
  const [kind, setKind] = useState<Kind>(isKind(params.kind) ? params.kind : 'task');
  const [title, setTitle] = useState('');
  const [dueDate, setDueDate] = useState<LocalDate | null>(null);
  const [remindAt, setRemindAt] = useState<TimeOfDay>(DEFAULT_REMINDER_TIME);
  const [lengthChoice, setLengthChoice] = useState<LengthChoice>(null);
  const [otherMinutes, setOtherMinutes] = useState(DEFAULT_OTHER_MINUTES);
  const minutes = lengthChoice === OTHER_LENGTH ? otherMinutes : lengthChoice;
  const [chosenGoalId, setChosenGoalId] = useState<string | null>(params.goal ?? null);
  // Null until the user picks a place: the default is last on whichever goal is chosen.
  const [atIndex, setAtIndex] = useState<number | null>(null);
  const [firstStep, setFirstStep] = useState('');
  // Sharing is on by default, as in the prototype; the partner sees it once they join.
  const [shared, setShared] = useState(true);

  if (profile.isError) {
    return (
      <Screen title="Add something">
        <FormError message="Couldn't load your details. Check your connection and try again." />
        <PressButton label="Try again" variant="ghost" onPress={() => profile.refetch()} />
      </Screen>
    );
  }

  if (!profile.data) {
    return (
      <Screen title="Add something">
        <ActivityIndicator accessibilityLabel="Loading" color={palette.accent} />
      </Screen>
    );
  }

  const climbable = openGoals(goals.data ?? [], params.goal);
  const goal = climbable.find((g) => g.id === chosenGoalId) ?? climbable[0];
  const places = goal ? placementChoices(goal) : [];
  const place = atIndex ?? places.at(-1)?.value;

  const mutation = { task: addTask, habit: addHabit, step: addStep, goal: createGoal }[kind];
  // Opened from a link, the sheet has no screen behind it to go back to.
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));
  // A new goal opens straight onto its mountain, with the goal list underneath for Back.
  const showMountain = (goalId: string) =>
    router.canGoBack()
      ? router.dismissTo(`/goals/${goalId}`, { withAnchor: true })
      : router.replace(`/goals/${goalId}`, { withAnchor: true });
  const add = () => {
    const trimmed = title.trim();
    if (kind === 'task') addTask.mutate({ title: trimmed, dueDate, shared }, { onSuccess: close });
    if (kind === 'habit') {
      addHabit.mutate({ title: trimmed, remindAt, minutes, shared }, { onSuccess: close });
    }
    if (kind === 'step' && goal && place !== undefined) {
      addStep.mutate({ goalId: goal.id, title: trimmed, atIndex: place }, { onSuccess: close });
    }
    if (kind === 'goal') {
      createGoal.mutate(
        { title: trimmed, shared, firstStep: firstStep.trim() || FALLBACK_FIRST_STEP },
        { onSuccess: (created) => showMountain(created.id) },
      );
    }
  };
  const canAdd = kind !== 'step' || goal !== undefined;

  return (
    <Screen title="Add something">
      <SegmentedControl segments={KINDS} selected={kind} onSelect={setKind} />
      <TextField
        label="What is it?"
        value={title}
        onChangeText={setTitle}
        placeholder={PLACEHOLDERS[kind]}
        autoFocus
        returnKeyType="done"
      />
      {kind === 'task' ? (
        <DueDatePicker
          today={localDate(new Date(), profile.data.timeZone)}
          selected={dueDate}
          onSelect={setDueDate}
        />
      ) : null}
      {kind === 'habit' ? (
        <>
          <Stepper
            label="Remind me at"
            separator=":"
            upWord="Later"
            downWord="Earlier"
            parts={[
              {
                name: 'Reminder hour',
                text: remindAt.slice(0, 2),
                onStep: (step) => setRemindAt((time) => stepTime(time, 'hour', step)),
              },
              {
                name: 'Reminder minutes',
                text: remindAt.slice(3, 5),
                onStep: (step) => setRemindAt((time) => stepTime(time, 'minute', step)),
              },
            ]}
          />
          <ChoiceChips
            label="How long?"
            choices={LENGTH_CHOICES}
            selected={lengthChoice}
            onSelect={(choice) => {
              // Other starts from the chip that was chosen, so it feels like a fine-tune.
              if (choice === OTHER_LENGTH && typeof lengthChoice === 'number') {
                setOtherMinutes(lengthChoice);
              }
              setLengthChoice(choice);
            }}
          />
          {lengthChoice === OTHER_LENGTH ? (
            <Stepper
              label="Other length"
              separator=""
              upWord="Longer"
              downWord="Shorter"
              parts={[
                {
                  name: 'Length hours',
                  text: `${Math.floor(otherMinutes / 60)} hr`,
                  onStep: (step) => setOtherMinutes((m) => stepLength(m, 'hour', step)),
                },
                {
                  name: 'Length minutes',
                  text: `${otherMinutes % 60} min`,
                  onStep: (step) => setOtherMinutes((m) => stepLength(m, 'minute', step)),
                },
              ]}
            />
          ) : null}
        </>
      ) : null}
      {kind === 'step' && goals.isError ? (
        <FormError message="Couldn't load your goals. Check your connection and try again." />
      ) : null}
      {kind === 'step' && goals.isPending ? (
        <ActivityIndicator accessibilityLabel="Loading" color={palette.accent} />
      ) : null}
      {kind === 'step' && goals.isSuccess && !goal ? (
        <AppText muted>Make a goal first.</AppText>
      ) : null}
      {kind === 'step' && goal && place !== undefined ? (
        <>
          <ChoiceChips
            label="Which goal?"
            choices={climbable.map((g) => ({ label: g.title, value: g.id }))}
            selected={goal.id}
            onSelect={(goalId) => {
              setChosenGoalId(goalId);
              setAtIndex(null);
            }}
          />
          <ChoiceChips
            label="Where on the climb?"
            choices={places}
            selected={place}
            onSelect={setAtIndex}
          />
        </>
      ) : null}
      {kind === 'goal' ? (
        <TextField
          label="First small step"
          value={firstStep}
          onChangeText={setFirstStep}
          placeholder="The tiniest first move"
          returnKeyType="done"
        />
      ) : null}
      {/* A step is shared or private along with its goal. */}
      {kind !== 'step' ? (
        <ToggleRow label="Share with your partner" value={shared} onChange={setShared} />
      ) : null}
      {mutation.isError ? (
        <FormError message="That didn't save. Check your connection and try again." />
      ) : null}
      {canAdd ? (
        <PressButton
          label={BUTTON_LABELS[kind]}
          onPress={add}
          disabled={mutation.isPending || title.trim().length === 0}
        />
      ) : null}
    </Screen>
  );
}
