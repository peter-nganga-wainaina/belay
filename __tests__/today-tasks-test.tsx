// Integration test: adding and checking off to-dos through the real route tree, with fakes
// for Auth, the profile and task storage.
import { act, fireEvent, renderRouter, screen, within } from 'expo-router/testing-library';

import { type FakeAuthService } from '@/auth/FakeAuthService';
import { createSignedInFake, TEST_PASSWORD } from '@/auth/testing/signedInFake';
import { fakeServices } from '@/services/testing/fakeServices';
import { dueLabel } from '@/tasks/todayTasks';
import { localDate } from '@/time/localDate';
import { monthOf, shiftMonth } from '@/time/monthGrid';

const APP_DIR = './src/app';

let mockServices: ReturnType<typeof fakeServices>['services'];
jest.mock('@/services/realServices', () => ({ realServices: () => mockServices }));

let auth: FakeAuthService;

beforeEach(async () => {
  auth = await createSignedInFake('alex@example.com');
  mockServices = fakeServices(auth, { name: 'Alex', timeZone: 'UTC' }).services;
});

async function openToday() {
  await renderRouter(APP_DIR);
  await screen.findByRole('header', { name: 'Today' });
}

async function addTask(title: string, options: { due?: string; isPrivate?: boolean } = {}) {
  await fireEvent.press(screen.getByRole('button', { name: 'Add something' }));
  await fireEvent.changeText(await screen.findByLabelText('What is it?'), title);
  if (options.due) await fireEvent.press(screen.getByRole('radio', { name: options.due }));
  if (options.isPrivate) {
    await fireEvent(screen.getByLabelText('Share with your partner'), 'valueChange', false);
  }
  await fireEvent.press(screen.getByRole('button', { name: 'Add to-do' }));
  await screen.findByRole('checkbox', { name: title });
}

test('Today greets the user by name', async () => {
  await openToday();

  expect(await screen.findByText(/Hi Alex/)).toBeOnTheScreen();
});

test('an empty Today offers to add a first to-do', async () => {
  await openToday();

  expect(await screen.findByRole('button', { name: 'Add your first to-do' })).toBeOnTheScreen();
});

test('an added to-do appears under To do with its due day', async () => {
  await openToday();

  await addTask('Book a dentist', { due: 'Tomorrow' });

  const row = screen.getByRole('checkbox', { name: 'Book a dentist' }).parent!.parent!;
  expect(within(row).getByText('Due tomorrow')).toBeOnTheScreen();
  expect(screen.getByText('1 left')).toBeOnTheScreen();
});

describe('picking a date', () => {
  const today = () => localDate(new Date(), 'UTC');
  const twoMonthsOn = () => `${shiftMonth(monthOf(today()), 2)}-15`;
  const dayName = (date: string) =>
    new Intl.DateTimeFormat('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(new Date(`${date}T00:00:00Z`));

  async function openCalendar() {
    await openToday();
    await fireEvent.press(screen.getByRole('button', { name: 'Add something' }));
    await fireEvent.changeText(await screen.findByLabelText('What is it?'), 'Renew passport');
    await fireEvent.press(screen.getByRole('radio', { name: 'Pick a date' }));
  }

  test('a to-do can be due on any day months ahead', async () => {
    await openCalendar();
    await fireEvent.press(screen.getByRole('button', { name: 'Next month' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Next month' }));
    await fireEvent.press(screen.getByRole('button', { name: dayName(twoMonthsOn()) }));
    await fireEvent.press(screen.getByRole('button', { name: 'Add to-do' }));

    const row = (await screen.findByRole('checkbox', { name: 'Renew passport' })).parent!.parent!;
    expect(within(row).getByText(dueLabel(twoMonthsOn(), today())!)).toBeOnTheScreen();
  });

  test('the calendar starts at this month and cannot go back before it', async () => {
    await openCalendar();

    expect(screen.getByRole('button', { name: 'Previous month' })).toBeDisabled();
    expect(screen.getByRole('button', { name: dayName(today()) })).toBeEnabled();
  });
});

test('a private to-do shows that only the owner can see it', async () => {
  await openToday();

  await addTask('Private thing', { isPrivate: true });

  expect(screen.getByLabelText('Only you can see this')).toBeOnTheScreen();
});

test('checking a to-do off marks it done, and unchecking reopens it', async () => {
  await openToday();
  await addTask('Call the bank');
  const checkbox = screen.getByRole('checkbox', { name: 'Call the bank' });

  await fireEvent.press(checkbox);
  expect(await screen.findByText('0 left')).toBeOnTheScreen();
  expect(screen.getByRole('checkbox', { name: 'Call the bank' })).toBeChecked();

  await fireEvent.press(screen.getByRole('checkbox', { name: 'Call the bank' }));
  expect(await screen.findByText('1 left')).toBeOnTheScreen();
});

test('checking a to-do off is saved, not just shown', async () => {
  await openToday();
  await addTask('Call the bank');

  await fireEvent.press(screen.getByRole('checkbox', { name: 'Call the bank' }));
  await screen.findByText('0 left');

  const [saved] = await mockServices.tasks.listOpenOrDoneSince(new Date(0));
  expect(saved).toMatchObject({ title: 'Call the bank', doneAt: expect.any(Date) });
});

test("after signing out, the next user doesn't see the previous user's to-dos", async () => {
  await auth.signUp({
    email: 'sam@example.com',
    password: TEST_PASSWORD,
    name: 'Sam',
    timeZone: 'UTC',
  });
  const samsCode = auth.latestCodeSentTo('sam@example.com');
  await openToday();
  await addTask("Alex's secret");

  await fireEvent.press(screen.getByRole('tab', { name: 'Settings' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Sign out' }));
  await screen.findByRole('header', { name: 'Welcome back' });
  await act(() => auth.confirmSignUp('sam@example.com', samsCode));

  expect(await screen.findByRole('button', { name: 'Add your first to-do' })).toBeOnTheScreen();
  expect(screen.queryByRole('checkbox', { name: "Alex's secret" })).toBeNull();
});
