// Integration test: the phone's waiting reminders follow habits, ticks and settings, through the
// real route tree, with fakes for Auth, storage and the phone's notifications.
import { fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';

import { createSignedInFake } from '@/auth/testing/signedInFake';
import { type FakeLocalReminders } from '@/notifications/FakeLocalReminders';
import { fakeServices } from '@/services/testing/fakeServices';

const APP_DIR = './src/app';

let mockServices: ReturnType<typeof fakeServices>['services'];
let phone: FakeLocalReminders;
jest.mock('@/services/realServices', () => ({ realServices: () => mockServices }));

beforeEach(async () => {
  // Only the date is pinned (06:00 UTC), so timers and waiting work as normal.
  jest.useFakeTimers({
    now: new Date('2026-07-01T06:00:00Z'),
    doNotFake: [
      'nextTick',
      'setImmediate',
      'clearImmediate',
      'setTimeout',
      'clearTimeout',
      'setInterval',
      'clearInterval',
      'queueMicrotask',
      'requestAnimationFrame',
      'cancelAnimationFrame',
      'requestIdleCallback',
      'cancelIdleCallback',
      'performance',
      'hrtime',
    ],
  });
  const fakes = fakeServices(await createSignedInFake());
  mockServices = fakes.services;
  phone = fakes.reminders;
  await mockServices.habits.add({
    title: 'Read',
    minutes: null,
    remindAt: '19:00',
    shared: false,
    timesPerWeek: null,
  });
});

afterEach(() => jest.useRealTimers());

const waitingIds = () => phone.waiting.map((reminder) => reminder.id);

test("a habit's reminders and the evening check-in are waiting once the app opens", async () => {
  await renderRouter(APP_DIR);

  await waitFor(() => expect(waitingIds()).toContain('check-in:2026-07-01'));
  expect(phone.waiting.find((r) => r.title === 'Time for “Read”')?.at).toEqual(
    new Date('2026-07-01T19:00:00Z'),
  );
});

test("ticking today's only habit takes away today's reminder and check-in", async () => {
  await renderRouter(APP_DIR);
  await waitFor(() => expect(waitingIds()).toContain('check-in:2026-07-01'));

  await fireEvent.press(await screen.findByRole('checkbox', { name: 'Read' }));

  await waitFor(() => expect(waitingIds()).not.toContain('check-in:2026-07-01'));
  expect(waitingIds().some((id) => id.endsWith('2026-07-01'))).toBe(false);
  expect(waitingIds()).toContain('check-in:2026-07-02');
});

test('turning reminders off in Settings clears everything waiting', async () => {
  await renderRouter(APP_DIR, { initialUrl: '/settings/notifications' });
  await waitFor(() => expect(phone.waiting.length).toBeGreaterThan(0));

  await fireEvent(await screen.findByLabelText('Habit reminders'), 'valueChange', false);

  await waitFor(() => expect(phone.waiting).toEqual([]));
});
