// Integration test: renaming, re-sharing and deleting a goal from its mountain screen through
// the real route tree, with fakes for Auth, the profile and storage.
import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import { createSignedInFake } from '@/auth/testing/signedInFake';
import { fakeServices } from '@/services/testing/fakeServices';

const APP_DIR = './src/app';

let mockServices: ReturnType<typeof fakeServices>['services'];
jest.mock('@/services/realServices', () => ({ realServices: () => mockServices }));

beforeEach(async () => {
  mockServices = fakeServices(await createSignedInFake()).services;
});

/** Opens the Goals tab, then the goal's mountain, then its edit sheet. */
async function editGoal(goal: { title: string; shared: boolean }) {
  await mockServices.goals.create({ ...goal, firstStep: 'Buy shoes' });
  await renderRouter(APP_DIR, { initialUrl: '/goals' });
  await fireEvent.press(await screen.findByRole('button', { name: new RegExp(goal.title) }));
  await fireEvent.press(await screen.findByRole('button', { name: 'Edit goal' }));
  await screen.findByRole('header', { name: 'Edit goal' });
}

test('Edit goal opens with the goal’s name and sharing', async () => {
  await editGoal({ title: 'Run a 10k', shared: false });

  expect(screen.getByLabelText('Goal name').props.value).toBe('Run a 10k');
  expect(screen.getByLabelText('Share with your partner').props.value).toBe(false);
});

test('a renamed goal shows its new name on its mountain', async () => {
  await editGoal({ title: 'Run a 10k', shared: true });

  await fireEvent.changeText(screen.getByLabelText('Goal name'), 'Run a half marathon');
  await fireEvent.press(screen.getByRole('button', { name: 'Save changes' }));

  expect(await screen.findByRole('header', { name: 'Run a half marathon' })).toBeOnTheScreen();
});

test('a goal cannot be saved with a blank name', async () => {
  await editGoal({ title: 'Run a 10k', shared: true });

  await fireEvent.changeText(screen.getByLabelText('Goal name'), '');

  expect(screen.getByRole('button', { name: 'Save changes' })).toBeDisabled();
});

test('deleting a goal asks first, and Keep it keeps it', async () => {
  await editGoal({ title: 'Run a 10k', shared: true });

  await fireEvent.press(screen.getByRole('button', { name: 'Delete goal' }));
  expect(screen.getByText(/can't be undone/)).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Keep it' }));

  expect(screen.queryByText(/can't be undone/)).toBeNull();
  expect(await mockServices.goals.listMine()).toHaveLength(1);
});

test('a deleted goal is gone, back on the Goals list', async () => {
  await editGoal({ title: 'Run a 10k', shared: true });

  await fireEvent.press(screen.getByRole('button', { name: 'Delete goal' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Yes, delete it' }));

  expect(await screen.findByText(/No goals yet/)).toBeOnTheScreen();
  expect(await mockServices.goals.listMine()).toEqual([]);
});

test('a goal that is no longer there says so', async () => {
  await renderRouter(APP_DIR, { initialUrl: '/edit-goal?id=missing' });

  expect(await screen.findByText("This goal isn't here any more.")).toBeOnTheScreen();
});
