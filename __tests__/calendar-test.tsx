// Integration test: the Calendar buttons on Today, the camp sheet and the add sheet open the
// phone's "New event" form, through the real route tree with a fake calendar. When each event
// starts is the event logic's job (calendarEvents-test), so these check which event opens.
import { fireEvent, renderRouter, screen, waitFor, within } from 'expo-router/testing-library';

import { createSignedInFake } from '@/auth/testing/signedInFake';
import { FakePhoneCalendar } from '@/calendar/FakePhoneCalendar';
import { fakeServices } from '@/services/testing/fakeServices';
import { localDate } from '@/time/localDate';

const APP_DIR = './src/app';

let mockServices: ReturnType<typeof fakeServices>['services'];
jest.mock('@/services/realServices', () => ({ realServices: () => mockServices }));

let calendar: FakePhoneCalendar;

beforeEach(async () => {
  const fakes = fakeServices(await createSignedInFake());
  mockServices = fakes.services;
  calendar = fakes.calendar;
});

afterEach(() => jest.restoreAllMocks());

const today = () => localDate(new Date(), 'UTC');

async function givenHabit(title: string, timesPerWeek: number | null = null) {
  await mockServices.habits.add({
    title,
    remindAt: '06:00',
    minutes: 20,
    shared: true,
    timesPerWeek,
  });
}

async function givenGoal(title: string, firstStep: string) {
  const goal = await mockServices.goals.create({ title, shared: true, firstStep });
  const [step] = (await mockServices.goals.listMine()).find((g) => g.id === goal.id)!.steps;
  return { goalId: goal.id, stepId: step!.id };
}

/** Opens Today once its list has loaded. */
async function openToday() {
  await renderRouter(APP_DIR);
  await screen.findByLabelText('Up next');
}

const card = () => screen.getByLabelText('Up next');

describe('Today', () => {
  test('Calendar on the Up next card opens its event', async () => {
    await givenHabit('Stretch');
    await openToday();

    await fireEvent.press(within(card()).getByRole('button', { name: 'Calendar' }));

    await waitFor(() =>
      expect(calendar.added).toEqual([
        expect.objectContaining({ title: 'Stretch', repeatsDaily: true }),
      ]),
    );
  });

  test('a daily habit row opens an event that repeats every day', async () => {
    await givenHabit('Stretch');
    await openToday();

    await fireEvent.press(await screen.findByRole('button', { name: 'Add Stretch to calendar' }));

    await waitFor(() =>
      expect(calendar.added).toEqual([
        expect.objectContaining({ title: 'Stretch', repeatsDaily: true }),
      ]),
    );
  });

  test('a weekly habit row opens a single event', async () => {
    await givenHabit('Swim', 2);
    await openToday();

    await fireEvent.press(await screen.findByRole('button', { name: 'Add Swim to calendar' }));

    await waitFor(() =>
      expect(calendar.added).toEqual([
        expect.objectContaining({ title: 'Swim', repeatsDaily: false }),
      ]),
    );
  });

  test('a goal step row opens an event for the camp, noting its goal', async () => {
    await givenGoal('Plan the trip', 'Pick dates');
    await openToday();

    await fireEvent.press(
      await screen.findByRole('button', { name: 'Add Pick dates to calendar' }),
    );

    await waitFor(() =>
      expect(calendar.added).toEqual([
        expect.objectContaining({
          title: 'Pick dates',
          notes: expect.stringContaining('Plan the trip'),
        }),
      ]),
    );
  });

  test('a to-do row opens an event for the to-do', async () => {
    await mockServices.tasks.add({ title: 'Call the bank', dueDate: today(), shared: true });
    await openToday();

    await fireEvent.press(
      await screen.findByRole('button', { name: 'Add Call the bank to calendar' }),
    );

    await waitFor(() =>
      expect(calendar.added).toEqual([expect.objectContaining({ title: 'Call the bank' })]),
    );
  });

  test("says so when the calendar can't open", async () => {
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    calendar.failure = new Error('busy');
    await givenHabit('Stretch');
    await openToday();

    await fireEvent.press(within(card()).getByRole('button', { name: 'Calendar' }));

    expect(await screen.findByText("Couldn't open your calendar. Try again.")).toBeOnTheScreen();
  });

  test('without a calendar on the device, there are no calendar buttons', async () => {
    mockServices = { ...mockServices, calendar: new FakePhoneCalendar(false) };
    await givenHabit('Stretch');
    await openToday();

    expect(within(card()).queryByRole('button', { name: 'Calendar' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Add Stretch to calendar' })).toBeNull();
  });
});

describe('camp sheet', () => {
  test('"Block time in calendar" opens an event for the camp', async () => {
    const { goalId, stepId } = await givenGoal('Plan the trip', 'Pick dates');
    await renderRouter(APP_DIR, { initialUrl: `/camp?goalId=${goalId}&stepId=${stepId}` });
    await screen.findByRole('header', { name: 'Pick dates' });

    await fireEvent.press(screen.getByRole('button', { name: 'Block time in calendar' }));

    await waitFor(() =>
      expect(calendar.added).toEqual([
        expect.objectContaining({
          title: 'Pick dates',
          notes: expect.stringContaining('Plan the trip'),
        }),
      ]),
    );
  });

  test('a camp already done has no calendar button', async () => {
    const { goalId, stepId } = await givenGoal('Plan the trip', 'Pick dates');
    await mockServices.goals.addStep(goalId, 'Book flights');
    await mockServices.goals.completeStep(stepId);
    await renderRouter(APP_DIR, { initialUrl: `/camp?goalId=${goalId}&stepId=${stepId}` });
    await screen.findByText('Done. Nice.');

    expect(screen.queryByRole('button', { name: 'Block time in calendar' })).toBeNull();
  });
});

describe('add sheet', () => {
  /** Saves, and waits for the sheet to close so nothing is left moving between tests. */
  async function save(button: string) {
    await fireEvent.press(screen.getByRole('button', { name: button }));
    await waitFor(() => expect(screen.queryByLabelText('What is it?')).toBeNull());
  }

  async function openAdd(kind: string) {
    await renderRouter(APP_DIR, { initialUrl: `/add?kind=${kind}` });
    await screen.findByLabelText('What is it?');
  }

  test('"Add to calendar" is off to start with, and nothing opens', async () => {
    await openAdd('task');
    expect(screen.getByRole('switch', { name: 'Add to calendar' })).not.toBeChecked();

    await fireEvent.changeText(screen.getByLabelText('What is it?'), 'Call the bank');
    await save('Add to-do');

    expect(await mockServices.tasks.listOpenOrDoneSince(new Date(0))).toHaveLength(1);
    expect(calendar.added).toEqual([]);
  });

  test('with "Add to calendar" on, saving a to-do opens its event', async () => {
    await openAdd('task');
    await fireEvent.changeText(screen.getByLabelText('What is it?'), 'Call the bank');
    await fireEvent(screen.getByRole('switch', { name: 'Add to calendar' }), 'valueChange', true);
    await save('Add to-do');

    await waitFor(() =>
      expect(calendar.added).toEqual([expect.objectContaining({ title: 'Call the bank' })]),
    );
  });

  test('with "Add to calendar" on, saving a habit opens its event', async () => {
    await openAdd('habit');
    await fireEvent.changeText(screen.getByLabelText('What is it?'), 'Stretch');
    await fireEvent(screen.getByRole('switch', { name: 'Add to calendar' }), 'valueChange', true);
    await save('Add habit');

    await waitFor(() =>
      expect(calendar.added).toEqual([
        expect.objectContaining({ title: 'Stretch', repeatsDaily: true }),
      ]),
    );
  });

  test('with "Add to calendar" on, a new goal opens an event for its first camp', async () => {
    await openAdd('goal');
    await fireEvent.changeText(screen.getByLabelText('What is it?'), 'Plan the trip');
    await fireEvent.changeText(screen.getByLabelText('First small step'), 'Pick dates');
    await fireEvent(screen.getByRole('switch', { name: 'Add to calendar' }), 'valueChange', true);
    await save('Add goal');

    await waitFor(() =>
      expect(calendar.added).toEqual([
        expect.objectContaining({
          title: 'Pick dates',
          notes: expect.stringContaining('Plan the trip'),
        }),
      ]),
    );
  });

  test('with "Add to calendar" on, a new step opens an event for that camp', async () => {
    const { goalId } = await givenGoal('Plan the trip', 'Pick dates');
    await renderRouter(APP_DIR, { initialUrl: `/add?kind=step&goal=${goalId}` });
    await screen.findByRole('button', { name: 'Add step' });
    await fireEvent.changeText(screen.getByLabelText('What is it?'), 'Book flights');
    await fireEvent(screen.getByRole('switch', { name: 'Add to calendar' }), 'valueChange', true);
    await save('Add step');

    await waitFor(() =>
      expect(calendar.added).toEqual([
        expect.objectContaining({
          title: 'Book flights',
          notes: expect.stringContaining('Plan the trip'),
        }),
      ]),
    );
  });

  test('without a calendar on the device, there is no "Add to calendar"', async () => {
    mockServices = { ...mockServices, calendar: new FakePhoneCalendar(false) };
    await openAdd('task');

    expect(screen.queryByRole('switch', { name: 'Add to calendar' })).toBeNull();
  });
});
