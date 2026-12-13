import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { EmptyState } from '@/components/EmptyState';
import { FormError } from '@/components/FormScreen';
import { Icon } from '@/components/Icon';
import { PressButton } from '@/components/PressButton';
import { ReadOnlyRow } from '@/components/ReadOnlyRow';
import { Screen } from '@/components/Screen';
import { SectionHeader } from '@/components/SectionHeader';
import { StepSegments } from '@/components/StepSegments';
import { type Goal } from '@/goals/Goal';
import { goalSummary } from '@/goals/goalViews';
import { habitMeta, weeklyMeta } from '@/habits/todayHabits';
import { useGoals, usePartnerGoals } from '@/goals/useGoals';
import { useProfile } from '@/profile/useProfile';
import { dueLabel } from '@/tasks/todayTasks';
import { useTheme } from '@/theme/useTheme';
import { activitySentence, timeAgo } from '@/together/activityText';
import { type PartnerDay } from '@/together/PartnerDay';
import { partnerDayView } from '@/together/partnerDayView';
import {
  type ActivityEntry,
  type PartnerAction,
  type TogetherCard,
  TogetherError,
} from '@/together/Together';
import {
  useActivity,
  useSendToPartner,
  useSetHeart,
  useTogetherSummary,
} from '@/together/useTogether';
import { usePartnerDay } from '@/together/usePartnerDay';
import { formatXp } from '@/xp/Xp';

export default function TogetherScreen() {
  const palette = useTheme();
  const summary = useTogetherSummary();

  if (summary.isError) {
    return (
      <Screen title="Together">
        <FormError message="Couldn't load Together. Check your connection and try again." />
        <PressButton label="Try again" variant="ghost" onPress={() => summary.refetch()} />
      </Screen>
    );
  }
  if (!summary.data) {
    return (
      <Screen title="Together">
        <ActivityIndicator accessibilityLabel="Loading" color={palette.accent} />
      </Screen>
    );
  }

  const { me, partner } = summary.data;
  if (!partner) {
    return (
      <Screen title="Together" subtitle="You and your partner, side by side.">
        <View style={styles.pair}>
          <PersonCard card={me} isMe />
        </View>
        <EmptyState
          icon="people"
          title="Better together"
          message="Pair with your partner in Settings to keep each other going: you'll see each other's streak, shared goals and progress here."
          action={{ label: 'Go to Settings', onPress: () => router.push('/settings') }}
        />
      </Screen>
    );
  }

  return (
    <Screen title={`You & ${partner.name}`}>
      <View style={styles.pair}>
        <PersonCard card={me} isMe />
        <PersonCard card={partner} isMe={false} />
      </View>
      <PartnerActions partnerName={partner.name} />
      <PartnersDay partnerName={partner.name} />
      <SharedGoals myName={me.name} partnerName={partner.name} />
      <ActivityFeed myName={me.name} partnerName={partner.name} />
    </Screen>
  );
}

const days = (count: number) => (count === 1 ? '1 day' : `${count} days`);

function PersonCard({ card, isMe }: { card: TogetherCard; isMe: boolean }) {
  const palette = useTheme();
  const label = isMe ? `${card.name} (you)` : card.name;
  const share = card.habitsTotal === 0 ? 0 : card.habitsDone / card.habitsTotal;
  // A server from before XP on cards sends none; the card then leaves it out.
  const hasXp = typeof card.xp === 'number';
  const xp = hasXp ? `, ${formatXp(card.xp)} XP` : '';
  return (
    <View
      accessible
      accessibilityLabel={`${label}: ${days(card.streak)} streak${xp}, ${card.habitsDone} of ${card.habitsTotal} habits today`}
      style={[styles.card, { borderColor: palette.line }]}
    >
      <Initial name={card.name} isMe={isMe} size={44} />
      <AppText weight="bold" numberOfLines={1}>
        {label}
      </AppText>
      <View style={styles.streak}>
        <Icon name="flame" color={palette.flame} size={18} />
        <AppText weight="semibold" size={14}>
          {days(card.streak)}
        </AppText>
      </View>
      {hasXp ? (
        <View style={styles.streak}>
          <Icon name="bolt" color={palette.accent} size={16} />
          <AppText weight="semibold" size={14} style={{ color: palette.accent }}>
            {formatXp(card.xp)} XP
          </AppText>
        </View>
      ) : null}
      <View style={[styles.bar, { backgroundColor: palette.off }]}>
        <View
          style={[styles.barFill, { width: `${share * 100}%`, backgroundColor: palette.cocoa }]}
        />
      </View>
      <AppText muted size={13}>
        {card.habitsDone} of {card.habitsTotal} today
      </AppText>
    </View>
  );
}

function Initial({ name, isMe, size }: { name: string; isMe: boolean; size: number }) {
  const palette = useTheme();
  return (
    <View
      style={[
        styles.initial,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: isMe ? palette.maroon : palette.cocoa,
        },
      ]}
    >
      <AppText weight="bold" size={size * 0.42} style={{ color: palette.onBrand }}>
        {name.slice(0, 1).toUpperCase()}
      </AppText>
    </View>
  );
}

function PartnerActions({ partnerName }: { partnerName: string }) {
  const sendToPartner = useSendToPartner();
  const send = (action: PartnerAction) => sendToPartner.mutate(action);
  const sent = sendToPartner.isSuccess
    ? `${sendToPartner.variables === 'nudge' ? 'Nudge' : 'Cheer'} sent to ${partnerName}`
    : null;
  return (
    <View style={styles.section}>
      <View style={styles.actions}>
        <View style={styles.grow}>
          <PressButton
            label={`Nudge ${partnerName}`}
            onPress={() => send('nudge')}
            disabled={sendToPartner.isPending}
          />
        </View>
        <View style={styles.grow}>
          <PressButton
            label="Send a cheer"
            variant="ghost"
            onPress={() => send('cheer')}
            disabled={sendToPartner.isPending}
          />
        </View>
      </View>
      {sent ? (
        <AppText muted accessibilityLiveRegion="polite">
          {sent}
        </AppText>
      ) : null}
      {sendToPartner.error ? (
        <FormError message={sendErrorMessage(sendToPartner.error, partnerName)} />
      ) : null}
    </View>
  );
}

function sendErrorMessage(error: Error, partnerName: string): string {
  if (error instanceof TogetherError && error.kind === 'nudge_too_soon') {
    return `You nudged ${partnerName} less than an hour ago. Give them a little time.`;
  }
  return "Couldn't send it. Check your connection and try again.";
}

/** The partner's shared habits and to-dos for their own day, to look at, not change. */
function PartnersDay({ partnerName }: { partnerName: string }) {
  const palette = useTheme();
  const partnerDay = usePartnerDay();
  const myTimeZone = useProfile().data?.timeZone;
  const title = `${partnerName}’s day`;
  if (partnerDay.isError) {
    return (
      <View style={styles.section}>
        <SectionHeader title={title} />
        <FormError
          message={`Couldn't load ${partnerName}’s day. Check your connection and try again.`}
        />
        <PressButton label="Try again" variant="ghost" onPress={() => partnerDay.refetch()} />
      </View>
    );
  }
  if (!partnerDay.data || !myTimeZone) {
    return partnerDay.isPending ? (
      <ActivityIndicator accessibilityLabel="Loading" color={palette.accent} />
    ) : null;
  }
  return (
    <PartnersDayLists
      day={partnerDay.data}
      // When it was loaded: each refresh, live or on return, moves the day on with it.
      now={new Date(partnerDay.dataUpdatedAt)}
      myTimeZone={myTimeZone}
      title={title}
    />
  );
}

type ListsProps = { day: PartnerDay; now: Date; myTimeZone: string; title: string };

function PartnersDayLists({ day, now, myTimeZone, title }: ListsProps) {
  const palette = useTheme();
  const view = partnerDayView(day, now, myTimeZone);
  const name = day.name;
  return (
    <View style={[styles.dayCard, { borderColor: palette.line }]}>
      <SectionHeader
        title={title}
        note={view.isOtherDay ? `${view.clock} for ${name}` : undefined}
      />
      <AppText muted size={13}>
        Only what {name} shares. You can look, not change.
      </AppText>
      {view.isEmpty ? (
        <AppText muted>
          {name} hasn&apos;t shared any habits or to-dos yet. Ones they share show up here.
        </AppText>
      ) : null}
      {view.everyDay.habits.length > 0 ? (
        <View>
          <AppText weight="bold" size={14} muted style={styles.listTitle}>
            Every day · {view.everyDay.doneCount} of {view.everyDay.habits.length} done
          </AppText>
          {view.everyDay.habits.map((habit) => (
            <ReadOnlyRow
              key={habit.id}
              title={habit.title}
              meta={habitMeta(habit)}
              isDone={habit.isDone}
            />
          ))}
        </View>
      ) : null}
      {view.thisWeek.length > 0 ? (
        <View>
          <AppText weight="bold" size={14} muted style={styles.listTitle}>
            This week
          </AppText>
          {view.thisWeek.map((habit) => (
            <ReadOnlyRow
              key={habit.id}
              title={habit.title}
              meta={weeklyMeta(habit)}
              isDone={habit.isDone}
            />
          ))}
        </View>
      ) : null}
      {view.todo.open.length + view.todo.done.length > 0 ? (
        <View>
          <AppText weight="bold" size={14} muted style={styles.listTitle}>
            To do · {view.todo.open.length} left
          </AppText>
          {[...view.todo.open, ...view.todo.done].map((task) => (
            <ReadOnlyRow
              key={task.id}
              title={task.title}
              meta={dueLabel(task.dueDate, view.today)}
              isDone={task.doneAt !== null}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}

function SharedGoals({ myName, partnerName }: { myName: string; partnerName: string }) {
  const mine = useGoals();
  const theirs = usePartnerGoals();
  const goals: { goal: Goal; ownerName: string; isMe: boolean }[] = [
    ...(mine.data ?? [])
      .filter((g) => g.shared)
      .map((goal) => ({ goal, ownerName: myName, isMe: true })),
    ...(theirs.data?.goals ?? []).map((goal) => ({ goal, ownerName: partnerName, isMe: false })),
  ];
  return (
    <View style={styles.section}>
      <SectionHeader title="Shared goals" />
      {goals.length === 0 ? (
        <AppText muted>Goals either of you shares show up here.</AppText>
      ) : (
        goals.map(({ goal, ownerName, isMe }) => {
          const { doneCount, total } = goalSummary(goal);
          return (
            <View key={goal.id} style={styles.goalRow}>
              <Initial name={ownerName} isMe={isMe} size={28} />
              <View style={styles.grow}>
                <AppText weight="semibold">{goal.title}</AppText>
                <StepSegments doneCount={doneCount} total={total} />
              </View>
              <AppText muted size={13}>
                {doneCount}/{total}
              </AppText>
            </View>
          );
        })
      )}
    </View>
  );
}

function ActivityFeed({ myName, partnerName }: { myName: string; partnerName: string }) {
  const activity = useActivity();
  const setHeart = useSetHeart();
  // Read once per render; the labels don't need to tick by themselves.
  const [now] = useState(() => new Date());
  return (
    <View style={styles.section}>
      <SectionHeader title="Activity" />
      {activity.isError ? (
        <FormError message="Couldn't load the activity. Check your connection and try again." />
      ) : null}
      {activity.data?.length === 0 ? (
        <AppText muted>When either of you finishes something shared, it shows up here.</AppText>
      ) : null}
      {activity.data?.map((entry) => (
        <FeedEntry
          key={entry.id}
          entry={entry}
          myName={myName}
          partnerName={partnerName}
          now={now}
          onHeart={(hearted) => setHeart.mutate({ entryId: entry.id, hearted })}
        />
      ))}
    </View>
  );
}

type FeedEntryProps = {
  entry: ActivityEntry;
  myName: string;
  partnerName: string;
  now: Date;
  onHeart: (hearted: boolean) => void;
};

function FeedEntry({ entry, myName, partnerName, now, onHeart }: FeedEntryProps) {
  const palette = useTheme();
  const { who, what } = activitySentence(entry, partnerName);
  const heartColor = entry.hearted ? palette.accent : palette.off;
  return (
    <View style={styles.entry}>
      <Initial name={entry.by === 'me' ? myName : partnerName} isMe={entry.by === 'me'} size={28} />
      <View accessible accessibilityLabel={`${who} ${what}`} style={styles.grow}>
        <AppText size={15}>
          <AppText weight="bold" size={15}>
            {who}
          </AppText>{' '}
          {what}
        </AppText>
        <AppText muted size={12}>
          {timeAgo(entry.at, now)}
        </AppText>
      </View>
      {entry.by === 'partner' ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Heart ${partnerName}’s entry`}
          accessibilityState={{ checked: entry.hearted, selected: entry.hearted }}
          onPress={() => onHeart(!entry.hearted)}
          hitSlop={8}
          style={styles.heart}
        >
          <Icon name="heart" color={heartColor} size={24} />
        </Pressable>
      ) : entry.hearted ? (
        <View accessible accessibilityLabel={`${partnerName} hearted this`} style={styles.heart}>
          <Icon name="heart" color={heartColor} size={24} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  pair: { flexDirection: 'row', gap: 12 },
  actions: { flexDirection: 'row', gap: 12 },
  card: {
    flex: 1,
    borderWidth: 2,
    borderBottomWidth: 6,
    borderRadius: 22,
    padding: 14,
    gap: 6,
    alignItems: 'flex-start',
  },
  initial: { alignItems: 'center', justifyContent: 'center' },
  streak: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  bar: { alignSelf: 'stretch', height: 8, borderRadius: 4, overflow: 'hidden' },
  barFill: { height: 8, borderRadius: 4 },
  section: { gap: 12 },
  dayCard: { borderWidth: 2, borderRadius: 22, padding: 14, gap: 8 },
  listTitle: { marginTop: 6 },
  goalRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  entry: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  grow: { flex: 1, gap: 4 },
  heart: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
