// Integration test: editing and deleting to-dos from Today through the real route tree, with
// fakes for Auth, the profile and task storage.
import { fireEvent, renderRouter, screen, within } from 'expo-router/testing-library';

import { createSignedInFake } from '@/auth/testing/signedInFake';
import { fakeServices } from '@/services/testing/fakeServices';
import { type NewTask } from '@/tasks/Task';

const APP_DIR = './src/app';

let mockServices: ReturnType<typeof fakeServices>['services'];
jest.mock('@/services/realServices', () => ({ realServices: () => mockServices }));

beforeEach(async () => {
  mockServices = fakeServices(await createSignedInFake(), {
    name: 'Alex',
    timeZone: 'UTC',
  }).services;
});

async function openTaskOnToday(task: NewTask) {
  await mockServices.tasks.add(task);
  await renderRouter(APP_DIR);
  await fireEvent.press(await screen.findByRole('button', { name: `Edit ${task.title}` }));
  await screen.findByRole('header', { name: 'Edit to-do' });
}

test('tapping a to-do opens it with what was entered', async () => {
  await openTaskOnToday({ title: 'Book a dentist', dueDate: null, shared: false });

  expect(screen.getByLabelText('What is it?').props.value).toBe('Book a dentist');
  expect(screen.getByRole('radio', { name: 'No date' })).toBeChecked();
  expect(screen.getByLabelText('Share with your partner').props.value).toBe(false);
});

test('saved changes show on Today', async () => {
  await openTaskOnToday({ title: 'Book a dentist', dueDate: null, shared: true });

  await fireEvent.changeText(screen.getByLabelText('What is it?'), 'Book a dentist for May');
  await fireEvent.press(screen.getByRole('radio', { name: 'Tomorrow' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Save changes' }));

  const row = (await screen.findByRole('checkbox', { name: 'Book a dentist for May' })).parent!
    .parent!;
  expect(within(row).getByText('Due tomorrow')).toBeOnTheScreen();
  expect(screen.queryByRole('checkbox', { name: 'Book a dentist' })).toBeNull();
});

test('a to-do cannot be saved with a blank title', async () => {
  await openTaskOnToday({ title: 'Book a dentist', dueDate: null, shared: true });

  await fireEvent.changeText(screen.getByLabelText('What is it?'), '  ');

  expect(screen.getByRole('button', { name: 'Save changes' })).toBeDisabled();
});

test('a deleted to-do is gone from Today and from storage', async () => {
  await openTaskOnToday({ title: 'Book a dentist', dueDate: null, shared: true });

  await fireEvent.press(screen.getByRole('button', { name: 'Delete to-do' }));

  expect(await screen.findByRole('button', { name: 'Add your first to-do' })).toBeOnTheScreen();
  expect(await mockServices.tasks.listOpenOrDoneSince(new Date(0))).toEqual([]);
});

test('a to-do that is no longer there says so', async () => {
  await renderRouter(APP_DIR, { initialUrl: '/edit-task?id=missing' });

  expect(await screen.findByText("This to-do isn't here any more.")).toBeOnTheScreen();
});
