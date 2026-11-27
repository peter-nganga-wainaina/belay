// Integration test: editing and deleting (archiving) habits from Today through the real route
// tree, with fakes for Auth, the profile and storage.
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

const READ: NewHabit = {
  title: 'Read',
  minutes: 30,
  remindAt: '07:30',
  shared: true,
  timesPerWeek: null,
};

async function openHabitOnToday(habit: NewHabit) {
  await mockServices.habits.add(habit);
  await renderRouter(APP_DIR);
  await fireEvent.press(await screen.findByRole('button', { name: `Edit ${habit.title}` }));
  await screen.findByRole('header', { name: 'Edit habit' });
}

test('tapping a habit opens it with what was entered', async () => {
  await openHabitOnToday({ ...READ, shared: false });

  expect(screen.getByLabelText('What is it?').props.value).toBe('Read');
  expect(screen.getByLabelText('Reminder hour')).toHaveTextContent('07');
  expect(screen.getByLabelText('Reminder minutes')).toHaveTextContent('30');
  expect(screen.getByRole('radio', { name: '30 min' })).toBeChecked();
  expect(screen.getByLabelText('Share with your partner').props.value).toBe(false);
});

test('a habit with a length that has no chip opens on Other, at that length', async () => {
  await openHabitOnToday({ ...READ, minutes: 45 });

  expect(screen.getByRole('radio', { name: 'Other' })).toBeChecked();
  expect(screen.getByLabelText('Length minutes')).toHaveTextContent('45 min');
});

test('saved changes show on Today', async () => {
  await openHabitOnToday(READ);

  await fireEvent.changeText(screen.getByLabelText('What is it?'), 'Read a chapter');
  await fireEvent.press(screen.getByRole('button', { name: 'Later reminder hour' }));
  await fireEvent.press(screen.getByRole('radio', { name: '1 hr' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Save changes' }));

  const row = (await screen.findByRole('checkbox', { name: 'Read a chapter' })).parent!.parent!;
  expect(within(row).getByText('08:30 · 1 hr')).toBeOnTheScreen();
});

test('a habit cannot be saved with a blank title', async () => {
  await openHabitOnToday(READ);

  await fireEvent.changeText(screen.getByLabelText('What is it?'), ' ');

  expect(screen.getByRole('button', { name: 'Save changes' })).toBeDisabled();
});

test('a deleted habit leaves Today but the days it was done are kept', async () => {
  const today = localDate(new Date(), 'UTC');
  const { id } = await mockServices.habits.add(READ);
  await mockServices.habits.setDoneOn(id, today, true);
  await renderRouter(APP_DIR);
  await fireEvent.press(await screen.findByRole('button', { name: 'Edit Read' }));

  await fireEvent.press(await screen.findByRole('button', { name: 'Delete habit' }));

  expect(await screen.findByRole('button', { name: 'Add your first to-do' })).toBeOnTheScreen();
  expect(await mockServices.habits.listActive()).toEqual([]);
  expect(await mockServices.habits.listLogsSince(today)).toEqual([{ habitId: id, day: today }]);
});

test('deleting the only habit left today completes the day on the streak pill', async () => {
  const today = localDate(new Date(), 'UTC');
  const { id } = await mockServices.habits.add(READ);
  await mockServices.habits.add({ ...READ, title: 'Stretch' });
  await mockServices.habits.setDoneOn(id, today, true);
  await renderRouter(APP_DIR);
  await screen.findByRole('button', { name: '0 day streak' });

  await fireEvent.press(screen.getByRole('button', { name: 'Edit Stretch' }));
  await fireEvent.press(await screen.findByRole('button', { name: 'Delete habit' }));

  expect(await screen.findByRole('button', { name: '1 day streak' })).toBeOnTheScreen();
});

test('a habit that is no longer there says so', async () => {
  await renderRouter(APP_DIR, { initialUrl: '/edit-habit?id=missing' });

  expect(await screen.findByText("This habit isn't here any more.")).toBeOnTheScreen();
});
