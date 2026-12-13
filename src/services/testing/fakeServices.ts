import { type FakeAuthService } from '@/auth/FakeAuthService';
import { FakePhoneCalendar } from '@/calendar/FakePhoneCalendar';
import { FakeHaptics } from '@/celebrations/FakeHaptics';
import { FakeClaudeConnection } from '@/claude/FakeClaudeConnection';
import { FakeGoalStore } from '@/goals/FakeGoalsRepository';
import { type GoalsRepository } from '@/goals/Goal';
import { FakeHabitStore } from '@/habits/FakeHabitsRepository';
import { type HabitsRepository } from '@/habits/Habit';
import { FakeLiveUpdates } from '@/live/FakeLiveUpdates';
import { FakeLocalReminders } from '@/notifications/FakeLocalReminders';
import { FakeNotificationSettingsRepository } from '@/notifications/FakeNotificationSettingsRepository';
import { FakeNotificationTaps } from '@/notifications/FakeNotificationTaps';
import { FakePushTokenStore } from '@/notifications/FakePushTokenStore';
import { type PushTokenRepository } from '@/notifications/PushTokens';
import { FakePartnershipStore } from '@/partnership/FakePartnershipRepository';
import { type PartnershipRepository } from '@/partnership/Partnership';
import { type Profile } from '@/profile/Profile';
import { FakeProfileRepository } from '@/profile/FakeProfileRepository';
import { FakeAppUpdates } from '@/release/FakeAppUpdates';
import { type StreakService } from '@/streaks/Streak';
import { FakeStreakNotices } from '@/streaks/FakeStreakNotices';
import { FakeRestDayStore } from '@/streaks/FakeStreakService';
import { FakeTaskStore } from '@/tasks/FakeTasksRepository';
import { type TasksRepository } from '@/tasks/Task';
import { localDate } from '@/time/localDate';
import { FakePartnerDayRepository } from '@/together/FakePartnerDayRepository';
import { FakeTogetherStore } from '@/together/FakeTogetherRepository';
import { type TogetherCard, type TogetherRepository } from '@/together/Together';
import { FakeHomeScreenWidget } from '@/widget/FakeHomeScreenWidget';
import { FakeWidgetPreferences } from '@/widget/FakeWidgetPreferences';
import { FakeFreezeStore } from '@/xp/FakeFreezeStore';
import { FakeXpRepository } from '@/xp/FakeXpRepository';

import { type AppServices } from '../ServicesContext';

/** The push token every fake phone has. */
export const FAKE_PHONE = { token: 'ExponentPushToken[fake-phone]', platform: 'ios' } as const;

/**
 * Fake services around a FakeAuthService. Tasks, habits and goals belong to whoever is signed in,
 * like Row Level Security, so switching users switches what is visible.
 */
export function fakeServices(
  auth: FakeAuthService,
  profile: Pick<Profile, 'name' | 'timeZone'> = { name: 'Alex', timeZone: 'UTC' },
) {
  // Settings can change the time zone and rest days, so everything reads the live profile.
  const profileRepository = new FakeProfileRepository(profile);
  const taskStore = new FakeTaskStore();
  const signedInTasks = async (): Promise<TasksRepository> => {
    const session = await auth.getSession();
    if (!session) throw new Error('Not signed in');
    return taskStore.repositoryFor(session.user.id);
  };
  const tasks: TasksRepository = {
    add: async (task) => (await signedInTasks()).add(task),
    listOpenOrDoneSince: async (since) => (await signedInTasks()).listOpenOrDoneSince(since),
    setDone: async (id, isDone) => (await signedInTasks()).setDone(id, isDone),
    update: async (id, changes) => (await signedInTasks()).update(id, changes),
    remove: async (id) => (await signedInTasks()).remove(id),
  };
  const habitStore = new FakeHabitStore();
  const signedInHabits = async (): Promise<HabitsRepository> => {
    const session = await auth.getSession();
    if (!session) throw new Error('Not signed in');
    return habitStore.repositoryFor(session.user.id, (await profileRepository.getMine()).timeZone);
  };
  const habits: HabitsRepository = {
    add: async (habit) => (await signedInHabits()).add(habit),
    listActive: async () => (await signedInHabits()).listActive(),
    listLogsSince: async (day) => (await signedInHabits()).listLogsSince(day),
    setDoneOn: async (id, day, isDone) => (await signedInHabits()).setDoneOn(id, day, isDone),
    update: async (id, changes) => (await signedInHabits()).update(id, changes),
    archive: async (id) => (await signedInHabits()).archive(id),
  };
  const partnershipStore = new FakePartnershipStore();
  const goalStore = new FakeGoalStore((userId) => partnershipStore.partnerOf(userId));
  const signedInGoals = async (): Promise<GoalsRepository> => {
    const session = await auth.getSession();
    if (!session) throw new Error('Not signed in');
    return goalStore.repositoryFor(session.user.id);
  };
  const goals: GoalsRepository = {
    create: async (goal) => (await signedInGoals()).create(goal),
    listMine: async () => (await signedInGoals()).listMine(),
    listPartnerGoals: async () => (await signedInGoals()).listPartnerGoals(),
    addStep: async (id, title, atIndex) => (await signedInGoals()).addStep(id, title, atIndex),
    moveStep: async (id, direction) => (await signedInGoals()).moveStep(id, direction),
    removeStep: async (id) => (await signedInGoals()).removeStep(id),
    renameStep: async (id, title) => (await signedInGoals()).renameStep(id, title),
    completeStep: async (id) => (await signedInGoals()).completeStep(id),
    update: async (id, changes) => (await signedInGoals()).update(id, changes),
    remove: async (id) => (await signedInGoals()).remove(id),
  };
  const freezeStore = new FakeFreezeStore();
  const restDayStore = new FakeRestDayStore(freezeStore);
  const streaks: StreakService = {
    refresh: async () => {
      const session = await auth.getSession();
      if (!session) throw new Error('Not signed in');
      const { timeZone, restDaysPerWeek } = await profileRepository.getMine();
      const user = { id: session.user.id, timeZone, restDaysPerWeek };
      return restDayStore.serviceFor(habitStore, user).refresh();
    },
  };
  const signedInPartnership = async (): Promise<PartnershipRepository> => {
    const session = await auth.getSession();
    if (!session) throw new Error('Not signed in');
    const { name } = await profileRepository.getMine();
    return partnershipStore.repositoryFor({ id: session.user.id, name });
  };
  const partnership: PartnershipRepository = {
    getMine: async () => (await signedInPartnership()).getMine(),
    createInvite: async () => (await signedInPartnership()).createInvite(),
    join: async (code) => (await signedInPartnership()).join(code),
    leave: async () => (await signedInPartnership()).leave(),
  };
  // Cards are worked out from the other fakes, as together_summary() does from the tables. The
  // partner's profile isn't faked, so their day is in UTC with one rest day a week.
  const cardFor = async (userId: string): Promise<TogetherCard> => {
    const session = await auth.getSession();
    const isMe = session?.user.id === userId;
    const profile = isMe
      ? await profileRepository.getMine()
      : { name: partnershipStore.nameOf(userId), timeZone: 'UTC', restDaysPerWeek: 1 };
    const userHabits = habitStore.repositoryFor(userId, profile.timeZone);
    const today = localDate(new Date(), profile.timeZone);
    const daily = (await userHabits.listActive()).filter((habit) => habit.timesPerWeek === null);
    const doneToday = new Set(
      (await userHabits.listLogsSince(today))
        .filter((log) => log.day === today)
        .map((log) => log.habitId),
    );
    const { streak } = await restDayStore
      .serviceFor(habitStore, { id: userId, ...profile })
      .refresh();
    const { balance: xp } = await new FakeXpRepository({
      habits: userHabits,
      tasks: taskStore.repositoryFor(userId),
      goals: goalStore.repositoryFor(userId),
      freezes: { store: freezeStore, userId: async () => userId },
    }).getWallet();
    return {
      name: profile.name,
      streak,
      xp,
      habitsDone: daily.filter((habit) => doneToday.has(habit.id)).length,
      habitsTotal: daily.length,
    };
  };
  const togetherStore = new FakeTogetherStore({
    partnerOf: (userId) => partnershipStore.partnerOf(userId),
    cardFor,
  });
  const signedInTogether = async (): Promise<TogetherRepository> => {
    const session = await auth.getSession();
    if (!session) throw new Error('Not signed in');
    return togetherStore.repositoryFor(session.user.id);
  };
  const together: TogetherRepository = {
    getSummary: async () => (await signedInTogether()).getSummary(),
    listActivity: async () => (await signedInTogether()).listActivity(),
    setHeart: async (id, hearted) => (await signedInTogether()).setHeart(id, hearted),
    send: async (action) => (await signedInTogether()).send(action),
  };
  // The partner's profile isn't faked, so their day is in this time zone; tests may change it.
  const partnerProfile = { timeZone: 'UTC' };
  const partnerDay = new FakePartnerDayRepository(async () => {
    const session = await auth.getSession();
    if (!session) throw new Error('Not signed in');
    const partnerId = partnershipStore.partnerOf(session.user.id);
    if (!partnerId) return null;
    return {
      name: partnershipStore.nameOf(partnerId),
      timeZone: partnerProfile.timeZone,
      habits: habitStore.repositoryFor(partnerId, partnerProfile.timeZone),
      tasks: taskStore.repositoryFor(partnerId),
    };
  });
  const live = new FakeLiveUpdates();
  const calendar = new FakePhoneCalendar();
  const haptics = new FakeHaptics();
  const reminders = new FakeLocalReminders();
  const notificationTaps = new FakeNotificationTaps();
  const pushTokenStore = new FakePushTokenStore();
  const signedInPushTokens = async (): Promise<PushTokenRepository> => {
    const session = await auth.getSession();
    if (!session) throw new Error('Not signed in');
    return pushTokenStore.repositoryFor(session.user.id);
  };
  const pushTokens: PushTokenRepository = {
    register: async (phone) => (await signedInPushTokens()).register(phone),
    unregister: async (token) => (await signedInPushTokens()).unregister(token),
  };
  const appUpdates = new FakeAppUpdates();
  const homeScreenWidget = new FakeHomeScreenWidget();
  const widgetPreferences = new FakeWidgetPreferences();
  const streakNotices = new FakeStreakNotices();
  const claudeConnection = new FakeClaudeConnection();
  const services: AppServices = {
    claudeConnection,
    claudeSetup: {
      address: 'https://belay.test/functions/v1/mcp',
      clientId: 'claude-client-id',
    },
    appUpdates,
    auth,
    calendar,
    goals,
    habits,
    haptics,
    homeScreenWidget,
    live,
    notificationSettings: new FakeNotificationSettingsRepository(),
    notificationTaps,
    partnerDay,
    partnership,
    profile: profileRepository,
    pushToken: { current: async () => FAKE_PHONE },
    pushTokens,
    reminders,
    streakNotices,
    streaks,
    tasks,
    together,
    widgetPreferences,
    // Reads the signed-in user's things through the wrappers above, so it follows sign-ins.
    xp: new FakeXpRepository({
      habits,
      tasks,
      goals,
      freezes: {
        store: freezeStore,
        userId: async () => {
          const session = await auth.getSession();
          if (!session) throw new Error('Not signed in');
          return session.user.id;
        },
      },
    }),
  };
  return {
    services,
    claudeConnection,
    taskStore,
    habitStore,
    goalStore,
    freezeStore,
    partnershipStore,
    togetherStore,
    live,
    reminders,
    pushTokenStore,
    notificationTaps,
    calendar,
    haptics,
    appUpdates,
    homeScreenWidget,
    widgetPreferences,
    streakNotices,
    partnerProfile,
  };
}
