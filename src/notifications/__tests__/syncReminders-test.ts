import { FakeLocalReminders } from '../FakeLocalReminders';
import { type Reminder } from '../reminderPlan';
import { syncReminders } from '../syncReminders';

const READ: Reminder = {
  id: 'habit:read:2026-07-01',
  at: new Date('2026-07-01T07:30:00Z'),
  title: 'Time for “Read”',
  body: 'Just 5 minutes counts.',
};

test('with permission, the plan replaces what was waiting', async () => {
  const phone = new FakeLocalReminders('granted');

  await syncReminders(phone, [READ]);

  expect(phone.waiting).toEqual([READ]);
});

test('the first time there is something to remind, the user is asked', async () => {
  const phone = new FakeLocalReminders('undetermined', 'granted');

  await syncReminders(phone, [READ]);

  expect(phone.timesAsked).toBe(1);
  expect(phone.waiting).toEqual([READ]);
});

test('if the user says no, nothing is scheduled', async () => {
  const phone = new FakeLocalReminders('undetermined', 'denied');

  await syncReminders(phone, [READ]);

  expect(phone.waiting).toEqual([]);
});

test('once the user has said no, they are not asked again', async () => {
  const phone = new FakeLocalReminders('denied');

  await syncReminders(phone, [READ]);

  expect(phone.timesAsked).toBe(0);
  expect(phone.waiting).toEqual([]);
});

test('nothing to remind clears what was waiting, without asking', async () => {
  const phone = new FakeLocalReminders('undetermined');
  phone.waiting = [READ];

  await syncReminders(phone, []);

  expect(phone.timesAsked).toBe(0);
  expect(phone.waiting).toEqual([]);
});

test('where notifications are unavailable, nothing happens', async () => {
  const phone = new FakeLocalReminders('unavailable');

  await syncReminders(phone, [READ]);

  expect(phone.waiting).toEqual([]);
});
