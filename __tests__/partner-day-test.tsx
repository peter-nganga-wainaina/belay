// Integration test: the partner's day on the Together tab, through the real route tree with
// fakes. The partner, Sam, is another user in the same fake stores.
import { fireEvent, renderRouter, screen, waitFor, within } from 'expo-router/testing-library';

import { createSignedInFake } from '@/auth/testing/signedInFake';
import { fakeServices } from '@/services/testing/fakeServices';
import { localDate } from '@/time/localDate';

const APP_DIR = './src/app';

let mockFake: ReturnType<typeof fakeServices>;
jest.mock('@/services/realServices', () => ({ realServices: () => mockFake.services }));

const HABIT = { minutes: null, remindAt: '08:00', timesPerWeek: null };

async function pairedWithSam(myTimeZone: string) {
  mockFake = fakeServices(await createSignedInFake(), { name: 'Alex', timeZone: myTimeZone });
  const invite = await mockFake.partnershipStore
    .repositoryFor({ id: 'sam', name: 'Sam' })
    .createInvite();
  if (invite.status !== 'inviting') throw new Error('Expected an invite');
  await mockFake.services.partnership.join(invite.code);
}

beforeEach(() => pairedWithSam('UTC'));

async function openTogether() {
  await renderRouter(APP_DIR, { initialUrl: '/together' });
  return screen.findByText(/Only what Sam shares/);
}

const section = () => screen.getByText(/Only what Sam shares/).parent!.parent!;

test('shows only what the partner shares of their day, without anything to tick', async () => {
  const samsHabits = mockFake.habitStore.repositoryFor('sam', 'UTC');
  const samsTasks = mockFake.taskStore.repositoryFor('sam');
  const run = await samsHabits.add({ ...HABIT, title: 'Morning run', shared: true });
  await samsHabits.add({ ...HABIT, title: 'Journal', shared: true });
  await samsHabits.add({ ...HABIT, title: 'Private habit', shared: false });
  await samsHabits.add({ ...HABIT, title: 'Gym', timesPerWeek: 3, shared: true });
  await samsTasks.add({ title: 'Book flights', dueDate: null, shared: true });
  await samsTasks.add({ title: 'Private to-do', dueDate: null, shared: false });
  await samsHabits.setDoneOn(run.id, localDate(new Date(), 'UTC'), true);

  await openTogether();

  expect(screen.getByText('Every day · 1 of 2 done')).toBeOnTheScreen();
  expect(screen.getByLabelText(/^Morning run, .*done$/)).toBeOnTheScreen();
  expect(screen.getByLabelText(/^Journal, .*not done yet$/)).toBeOnTheScreen();
  expect(screen.getByText('This week')).toBeOnTheScreen();
  expect(screen.getByText('Gym')).toBeOnTheScreen();
  expect(screen.getByText('To do · 1 left')).toBeOnTheScreen();
  expect(screen.getByText('Book flights')).toBeOnTheScreen();
  expect(screen.queryByText('Private habit')).not.toBeOnTheScreen();
  expect(screen.queryByText('Private to-do')).not.toBeOnTheScreen();
  expect(within(section()).queryByRole('checkbox')).not.toBeOnTheScreen();
  expect(within(section()).queryByRole('switch')).not.toBeOnTheScreen();
});

test('says when it is already another day for the partner, with their date and time', async () => {
  // 12 hours behind UTC, and Sam 14 ahead: 26 hours apart, so never the same date.
  await pairedWithSam('Etc/GMT+12');
  mockFake.partnerProfile.timeZone = 'Etc/GMT-14';

  await openTogether();

  expect(screen.getByText(/^\w{3}, \w{3} \d{1,2} · \d{2}:\d{2} for Sam$/)).toBeOnTheScreen();
});

test('on the same day, the clock is left out', async () => {
  await openTogether();

  expect(screen.queryByText(/ for Sam$/)).not.toBeOnTheScreen();
});

test('with nothing shared it says so', async () => {
  await openTogether();

  expect(screen.getByText(/Sam hasn't shared any habits or to-dos yet/)).toBeOnTheScreen();
});

test("a day that can't load says so and can be tried again", async () => {
  const load = mockFake.services.partnerDay.load.bind(mockFake.services.partnerDay);
  mockFake.services.partnerDay.load = () => Promise.reject(new Error('offline'));
  await renderRouter(APP_DIR, { initialUrl: '/together' });

  // Two retries first, as for any query.
  expect(
    await screen.findByText(/Couldn't load Sam’s day/, {}, { timeout: 15_000 }),
  ).toBeOnTheScreen();

  mockFake.services.partnerDay.load = load;
  fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
  await waitFor(() => expect(screen.getByText(/Only what Sam shares/)).toBeOnTheScreen());
}, 20_000);
