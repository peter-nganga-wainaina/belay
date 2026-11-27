// Integration test: weekly habits (a number of times a week) on Today and in the add and edit
// sheets, through the real route tree, with fakes for Auth, the profile and storage.
import { fireEvent, renderRouter, screen, within } from 'expo-router/testing-library';

import { createSignedInFake } from '@/auth/testing/signedInFake';
import { type NewHabit } from '@/habits/Habit';
import { fakeServices } from '@/services/testing/fakeServices';
import { localDate } from '@/time/localDate';

const APP_DIR = './src/app';

let mockServices: ReturnType<typeof fakeServices>['services'];
jest.mock('@/services/realServices', () => ({ realServices: () => mockServices }));

beforeEach(async () => {
  mockServices = fakeServices(await createSignedInFake(), {
    name: 'Alex',
    timeZone: 'UTC',
  }).services;
});

const GYM: NewHabit = {
  title: 'Gym',
  minutes: null,
  remindAt: '18:00',
  shared: true,
  timesPerWeek: 4,
};

const findRowOf = async (title: string) =>
  (await screen.findByRole('checkbox', { name: title })).parent!.parent!;

test('a habit added for some days a week shows under This week, not Every day', async () => {
  await renderRouter(APP_DIR);
  await fireEvent.press(await screen.findByRole('button', { name: 'Add something' }));
  await fireEvent.press(await screen.findByRole('tab', { name: 'Habit' }));
  await fireEvent.changeText(screen.getByLabelText('What is it?'), 'Gym');

  await fireEvent.press(screen.getByRole('radio', { name: 'Some days a week' }));
  await fireEvent.press(screen.getByRole('button', { name: 'More times a week' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Add habit' }));

  const row = await findRowOf('Gym');
  expect(within(row).getByText('19:00 · 0 of 4 this week')).toBeOnTheScreen();
  expect(screen.getByRole('header', { name: 'This week' })).toBeOnTheScreen();
  expect(screen.queryByRole('header', { name: 'Every day' })).toBeNull();
});

test('the add sheet says how often can’t be changed once the habit is added', async () => {
  await renderRouter(APP_DIR, { initialUrl: '/add?kind=habit' });

  expect(await screen.findByText(/can’t change how often later/)).toBeOnTheScreen();
});

test('ticking a weekly habit counts it towards the week', async () => {
  await mockServices.habits.add(GYM);
  await renderRouter(APP_DIR);

  await fireEvent.press(await screen.findByRole('checkbox', { name: 'Gym' }));

  expect(await screen.findByText('18:00 · 1 of 4 this week')).toBeOnTheScreen();
});

test('a weekly habit left undone does not hold back the day streak', async () => {
  const today = localDate(new Date(), 'UTC');
  const read = await mockServices.habits.add({ ...GYM, title: 'Read', timesPerWeek: null });
  await mockServices.habits.add(GYM);
  await mockServices.habits.setDoneOn(read.id, today, true);

  await renderRouter(APP_DIR);

  expect(await screen.findByRole('button', { name: '1 day streak' })).toBeOnTheScreen();
  expect(screen.getByText('1 of 1 done')).toBeOnTheScreen();
});

test('Up next says when it is showing a weekly habit', async () => {
  await mockServices.habits.add(GYM);
  await renderRouter(APP_DIR);

  expect(await screen.findByText('Up next · Weekly habit')).toBeOnTheScreen();
});

test('editing a weekly habit says how often it repeats and keeps it weekly', async () => {
  await mockServices.habits.add(GYM);
  await renderRouter(APP_DIR);
  await fireEvent.press(await screen.findByRole('button', { name: 'Edit Gym' }));
  await screen.findByRole('header', { name: 'Edit habit' });

  expect(screen.getByText(/Repeats 4 times a week/)).toBeOnTheScreen();
  await fireEvent.changeText(screen.getByLabelText('What is it?'), 'Gym session');
  await fireEvent.press(screen.getByRole('button', { name: 'Save changes' }));

  expect(
    within(await findRowOf('Gym session')).getByText('18:00 · 0 of 4 this week'),
  ).toBeOnTheScreen();
});
