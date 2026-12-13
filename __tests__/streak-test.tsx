// Integration test: the streak pill, the flame strip and the streak sheet on Today, through
// the real route tree with fakes for Auth, the profile and storage.
import { router } from 'expo-router';
import { act, fireEvent, renderRouter, screen, waitFor, within } from 'expo-router/testing-library';

import { createSignedInFake } from '@/auth/testing/signedInFake';
import { continuePastStreakScreen } from '@/celebrations/testing/continuePastStreakScreen';
import { fakeServices } from '@/services/testing/fakeServices';
import { addDays, localDate } from '@/time/localDate';

const APP_DIR = './src/app';

let fake: ReturnType<typeof fakeServices>;
let mockServices: ReturnType<typeof fakeServices>['services'];
jest.mock('@/services/realServices', () => ({ realServices: () => mockServices }));

beforeEach(async () => {
  fake = fakeServices(await createSignedInFake(), { name: 'Alex', timeZone: 'UTC' });
  mockServices = fake.services;
});

async function openTodayWithHabit(title: string) {
  await mockServices.habits.add({
    title,
    minutes: null,
    remindAt: '07:00',
    shared: true,
    timesPerWeek: null,
  });
  await renderRouter(APP_DIR);
  await screen.findByRole('checkbox', { name: title });
}

test('a new user sees a streak of zero', async () => {
  await renderRouter(APP_DIR);

  expect(await screen.findByRole('button', { name: '0 day streak' })).toBeOnTheScreen();
});

test('finishing every habit today adds a day to the streak', async () => {
  await openTodayWithHabit('Read');

  await fireEvent.press(screen.getByRole('checkbox', { name: 'Read' }));
  await continuePastStreakScreen();

  expect(await screen.findByRole('button', { name: '1 day streak' })).toBeOnTheScreen();
});

test('the flame strip ends with today, lit once every habit is done', async () => {
  await openTodayWithHabit('Read');
  const strip = await screen.findByLabelText('This week');
  expect(within(strip).getByLabelText('Today: not done yet')).toBeOnTheScreen();

  await fireEvent.press(screen.getByRole('checkbox', { name: 'Read' }));
  await continuePastStreakScreen();

  expect(await within(strip).findByLabelText('Today: all habits done')).toBeOnTheScreen();
});

test('the pill opens a sheet explaining rest days', async () => {
  await renderRouter(APP_DIR);

  await fireEvent.press(await screen.findByRole('button', { name: '0 day streak' }));

  expect(await screen.findByRole('header', { name: '0 day streak' })).toBeOnTheScreen();
  expect(screen.getByText(/1 rest day left this week/)).toBeOnTheScreen();
});

test('the sheet shows the XP balance and all that was earned', async () => {
  await openTodayWithHabit('Read');
  await fireEvent.press(screen.getByRole('checkbox', { name: 'Read' }));
  await continuePastStreakScreen();
  await screen.findByRole('button', { name: '1 day streak' });

  await fireEvent.press(screen.getByRole('button', { name: '1 day streak' }));

  expect(await screen.findByText('10 XP')).toBeOnTheScreen();
  expect(screen.getByText('10 earned in all')).toBeOnTheScreen();
});

test('the XP is up to date each time the sheet opens', async () => {
  await openTodayWithHabit('Read');
  await fireEvent.press(screen.getByRole('button', { name: '0 day streak' }));
  await screen.findByText('0 XP');
  await act(() => router.back());
  await fireEvent.press(await screen.findByRole('checkbox', { name: 'Read' }));
  await continuePastStreakScreen();
  await screen.findByRole('button', { name: '1 day streak' });

  await fireEvent.press(screen.getByRole('button', { name: '1 day streak' }));

  expect(await screen.findByText('10 XP')).toBeOnTheScreen();
});

/** Finishes `count` to-dos, worth 10 XP each. */
async function earn(xp: number) {
  for (let i = 0; i < xp / 10; i++) {
    const task = await mockServices.tasks.add({
      title: `To-do ${i}`,
      dueDate: null,
      shared: false,
    });
    await mockServices.tasks.setDone(task.id, true);
  }
}

describe('XP and freezes', () => {
  test('Today shows the XP balance beside the streak, and it opens the streak screen', async () => {
    await earn(1240);
    await renderRouter(APP_DIR);

    await fireEvent.press(
      await screen.findByRole('button', { name: '1,240 XP. Open your streak and freezes' }),
    );

    expect(await screen.findByLabelText('Freezes')).toBeOnTheScreen();
  });

  test('ticking a habit adds to the XP on Today', async () => {
    await openTodayWithHabit('Read');
    await screen.findByRole('button', { name: /^0 XP/ });

    await fireEvent.press(screen.getByRole('checkbox', { name: 'Read' }));
    await continuePastStreakScreen();

    expect(await screen.findByRole('button', { name: /^10 XP/ })).toBeOnTheScreen();
  });

  test('the streak screen shows rest days left and freezes held', async () => {
    await renderRouter(APP_DIR);
    await fireEvent.press(await screen.findByRole('button', { name: '0 day streak' }));

    const card = await screen.findByLabelText('Freezes');
    expect(within(card).getByText('1 of 1 left')).toBeOnTheScreen();
    expect(within(card).getByLabelText('0 of 2 freezes held')).toBeOnTheScreen();
  });

  test('buying a freeze spends 200 XP and adds a freeze', async () => {
    await earn(250);
    await renderRouter(APP_DIR);
    await fireEvent.press(await screen.findByRole('button', { name: '0 day streak' }));

    await fireEvent.press(await screen.findByRole('button', { name: 'Buy a freeze · 200 XP' }));

    expect(await screen.findByText('Freeze added. You hold 1 of 2.')).toBeOnTheScreen();
    expect(screen.getByText('50 XP')).toBeOnTheScreen();
    expect(screen.getByLabelText('1 of 2 freezes held')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Buy a freeze · 200 XP' })).toBeDisabled();
  });

  test('a user short of XP is told how to earn it', async () => {
    await renderRouter(APP_DIR);
    await fireEvent.press(await screen.findByRole('button', { name: '0 day streak' }));

    expect(await screen.findByRole('button', { name: 'Buy a freeze · 200 XP' })).toBeDisabled();
    expect(
      screen.getByText('You need 200 XP. Each habit, to-do and camp earns 10.'),
    ).toBeOnTheScreen();
  });

  test('a user holding two freezes is told to use one first', async () => {
    await earn(600);
    await renderRouter(APP_DIR);
    await fireEvent.press(await screen.findByRole('button', { name: '0 day streak' }));
    const buy = await screen.findByRole('button', { name: 'Buy a freeze · 200 XP' });

    await fireEvent.press(buy);
    await screen.findByText('Freeze added. You hold 1 of 2.');
    await fireEvent.press(buy);

    expect(
      await screen.findByText(
        'Freeze added. You hold the most you can (2). Use one before buying more.',
      ),
    ).toBeOnTheScreen();
    expect(screen.getByText('200 XP')).toBeOnTheScreen();
    expect(buy).toBeDisabled();
  });
});

describe('a covered day', () => {
  const DAY = 24 * 60 * 60 * 1000;
  const today = () => localDate(new Date(), 'UTC');

  /** Read, added three days ago and done every day but yesterday, which a rest day covers. */
  async function missYesterday() {
    const { id } = await mockServices.habits.add({
      title: 'Read',
      minutes: null,
      remindAt: '07:00',
      shared: true,
      timesPerWeek: null,
    });
    fake.habitStore.habits.find((habit) => habit.id === id)!.createdAt = new Date(
      Date.now() - 3 * DAY,
    );
    await mockServices.habits.setDoneOn(id, addDays(today(), -2), true);
    await mockServices.habits.setDoneOn(id, addDays(today(), -3), true);
  }

  test('shows an ice flame and a one-off note that the streak is safe', async () => {
    await missYesterday();
    await renderRouter(APP_DIR);

    const strip = await screen.findByLabelText('This week');
    expect(within(strip).getByLabelText(/: covered by a rest day$/)).toBeOnTheScreen();
    expect(await screen.findByLabelText('Your streak is safe')).toBeOnTheScreen();
    expect(
      screen.getByText("Yesterday was covered by a rest day, so you're still on 2 days."),
    ).toBeOnTheScreen();
  });

  test('"Got it" puts the note away for good', async () => {
    await missYesterday();
    await renderRouter(APP_DIR);

    await fireEvent.press(await screen.findByRole('button', { name: 'Got it' }));

    await waitFor(() => expect(screen.queryByLabelText('Your streak is safe')).toBeNull());
    expect(fake.streakNotices.acknowledged).toBe(addDays(today(), -1));
  });

  test('a note already seen stays away', async () => {
    await missYesterday();
    fake.streakNotices.acknowledged = addDays(today(), -1);
    await renderRouter(APP_DIR);

    await screen.findByLabelText('This week');
    expect(screen.queryByLabelText('Your streak is safe')).toBeNull();
  });
});
