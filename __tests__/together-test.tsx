// Integration test: the Together tab through the real route tree, with fakes for Auth and
// storage. The partner, Sam, is another user in the same fake stores.
import { act, fireEvent, renderRouter, screen, waitFor, within } from 'expo-router/testing-library';

import { createSignedInFake } from '@/auth/testing/signedInFake';
import { fakeServices } from '@/services/testing/fakeServices';
import { localDate } from '@/time/localDate';

const APP_DIR = './src/app';

let mockServices: ReturnType<typeof fakeServices>['services'];
jest.mock('@/services/realServices', () => ({ realServices: () => mockServices }));

let fake: ReturnType<typeof fakeServices>;
let myId: string;

const HABIT = { minutes: null, remindAt: '08:00', timesPerWeek: null };

beforeEach(async () => {
  fake = fakeServices(await createSignedInFake(), { name: 'Alex', timeZone: 'UTC' });
  mockServices = fake.services;
  myId = (await mockServices.auth.getSession())!.user.id;
});

async function pairWithSam() {
  const invite = await fake.partnershipStore
    .repositoryFor({ id: 'sam', name: 'Sam' })
    .createInvite();
  if (invite.status !== 'inviting') throw new Error('Expected an invite');
  await mockServices.partnership.join(invite.code);
}

async function openTogether() {
  await renderRouter(APP_DIR, { initialUrl: '/together' });
}

test('without a partner, Together shows the user and says how to pair', async () => {
  await openTogether();

  expect(await screen.findByText(/Pair with your partner in Settings/)).toBeOnTheScreen();
  expect(screen.getByLabelText(/Alex \(you\)/)).toBeOnTheScreen();
});

test('paired, both cards show the streak and today’s habits, private ones counted', async () => {
  await pairWithSam();
  const today = localDate(new Date(), 'UTC');
  const read = await mockServices.habits.add({ ...HABIT, title: 'Read', shared: true });
  await mockServices.habits.add({ ...HABIT, title: 'Journal', shared: false });
  await mockServices.habits.setDoneOn(read.id, today, true);
  const samsHabits = fake.habitStore.repositoryFor('sam', 'UTC');
  const swim = await samsHabits.add({ ...HABIT, title: 'Swim', shared: false });
  await samsHabits.setDoneOn(swim.id, today, true);

  await openTogether();

  expect(await screen.findByRole('header', { name: 'You & Sam' })).toBeOnTheScreen();
  const mine = screen.getByLabelText(/Alex \(you\)/);
  expect(within(mine).getByText('1 of 2 today')).toBeOnTheScreen();
  expect(within(mine).getByText('0 days')).toBeOnTheScreen();
  const sams = screen.getByLabelText(/^Sam/);
  expect(within(sams).getByText('1 of 1 today')).toBeOnTheScreen();
  expect(within(sams).getByText('1 day')).toBeOnTheScreen();
  expect(screen.queryByText('Swim')).not.toBeOnTheScreen();
});

test('both cards show XP: what was earned, less what was spent on freezes', async () => {
  await pairWithSam();
  const samsTasks = fake.taskStore.repositoryFor('sam');
  for (let i = 0; i < 25; i++) {
    const task = await samsTasks.add({ title: `To-do ${i}`, dueDate: null, shared: false });
    await samsTasks.setDone(task.id, true);
  }
  fake.freezeStore.add('sam', 200);

  await openTogether();

  await screen.findByRole('header', { name: 'You & Sam' });
  expect(within(screen.getByLabelText(/Alex \(you\)/)).getByText('0 XP')).toBeOnTheScreen();
  const sams = screen.getByLabelText(/^Sam: 0 days streak, 50 XP,/);
  expect(within(sams).getByText('50 XP')).toBeOnTheScreen();
  expect(within(sams).queryByText(/freeze/i)).toBeNull();
});

test('shared goals from both users are listed, private ones are not', async () => {
  await pairWithSam();
  await mockServices.goals.create({ title: 'Run a 10k', shared: true, firstStep: 'Buy shoes' });
  await mockServices.goals.create({
    title: 'Write a will',
    shared: false,
    firstStep: 'Find a form',
  });
  await fake.goalStore
    .repositoryFor('sam')
    .create({ title: 'Learn guitar', shared: true, firstStep: 'Buy a guitar' });

  await openTogether();

  expect(await screen.findByText('Run a 10k')).toBeOnTheScreen();
  expect(screen.getByText('Learn guitar')).toBeOnTheScreen();
  expect(screen.queryByText('Write a will')).not.toBeOnTheScreen();
});

test('the activity feed reads newest first, from each side', async () => {
  await pairWithSam();
  fake.togetherStore.record({ actorId: myId, kind: 'task_done', text: 'Book dentist' });
  fake.togetherStore.record({ actorId: 'sam', kind: 'step_done', text: 'Buy a guitar' });

  await openTogether();

  const entries = await screen.findAllByLabelText(/^(You|Sam) /);
  expect(entries.map((entry) => entry.props.accessibilityLabel)).toEqual([
    'Sam reached camp “Buy a guitar”',
    'You ticked off “Book dentist”',
  ]);
});

test('hearting the partner’s entry shows on both sides, and a second tap takes it back', async () => {
  await pairWithSam();
  fake.togetherStore.record({ actorId: 'sam', kind: 'step_done', text: 'Buy a guitar' });
  await openTogether();
  const heart = await screen.findByRole('button', { name: 'Heart Sam’s entry' });

  await fireEvent.press(heart);

  await waitFor(() =>
    expect(screen.getByRole('button', { name: 'Heart Sam’s entry' })).toBeSelected(),
  );
  const samsView = fake.togetherStore.repositoryFor('sam');
  expect((await samsView.listActivity())[0]?.hearted).toBe(true);

  await fireEvent.press(screen.getByRole('button', { name: 'Heart Sam’s entry' }));

  await waitFor(() =>
    expect(screen.getByRole('button', { name: 'Heart Sam’s entry' })).not.toBeSelected(),
  );
  expect((await samsView.listActivity())[0]?.hearted).toBe(false);
});

test('the user’s own entries show the partner’s heart but cannot be hearted', async () => {
  await pairWithSam();
  fake.togetherStore.record({ actorId: myId, kind: 'task_done', text: 'Book dentist' });
  const [entry] = await mockServices.together.listActivity();
  await fake.togetherStore.repositoryFor('sam').setHeart(entry!.id, true);

  await openTogether();

  expect(await screen.findByLabelText('Sam hearted this')).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: /^Heart/ })).not.toBeOnTheScreen();
});

test('nudging the partner says it was sent, and the feed shows it', async () => {
  await pairWithSam();
  await openTogether();

  await fireEvent.press(await screen.findByRole('button', { name: 'Nudge Sam' }));

  expect(await screen.findByText('Nudge sent to Sam')).toBeOnTheScreen();
  expect(await screen.findByLabelText('You nudged Sam')).toBeOnTheScreen();
  expect((await fake.togetherStore.repositoryFor('sam').listActivity())[0]?.kind).toBe('nudge');
});

test('a second nudge within the hour asks the user to give the partner time', async () => {
  await pairWithSam();
  await mockServices.together.send('nudge');
  await openTogether();

  await fireEvent.press(await screen.findByRole('button', { name: 'Nudge Sam' }));

  expect(await screen.findByText(/less than an hour ago/)).toBeOnTheScreen();
  expect(screen.queryByText('Nudge sent to Sam')).not.toBeOnTheScreen();
});

test('sending a cheer says it was sent, and the feed shows it', async () => {
  await pairWithSam();
  await openTogether();

  await fireEvent.press(await screen.findByRole('button', { name: 'Send a cheer' }));

  expect(await screen.findByText('Cheer sent to Sam')).toBeOnTheScreen();
  expect(await screen.findByLabelText('You sent Sam a cheer')).toBeOnTheScreen();
});

test('without a partner, there is no one to nudge or cheer', async () => {
  await openTogether();

  expect(await screen.findByText(/Pair with your partner in Settings/)).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: /^Nudge/ })).not.toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Send a cheer' })).not.toBeOnTheScreen();
});

test('the partner’s progress appears while the user is looking, without leaving the screen', async () => {
  await pairWithSam();
  await openTogether();
  expect(await screen.findByRole('header', { name: 'You & Sam' })).toBeOnTheScreen();

  fake.togetherStore.record({ actorId: 'sam', kind: 'task_done', text: 'Buy paint' });
  act(() => fake.live.emit());

  expect(await screen.findByLabelText('Sam ticked off “Buy paint”')).toBeOnTheScreen();
});
