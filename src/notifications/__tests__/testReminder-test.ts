import { FakeLocalReminders } from '../FakeLocalReminders';
import { sendTestReminder, testReminder } from '../testReminder';

const NOW = new Date('2026-12-12T09:00:00Z');

test('a test reminder comes a minute later, looking like a habit reminder', () => {
  expect(testReminder(NOW)).toEqual({
    id: `test:${NOW.getTime()}`,
    at: new Date('2026-12-12T09:01:00Z'),
    title: 'Test reminder from Belay',
    body: 'Your habit reminders will look like this.',
  });
});

test('with permission it is sent', async () => {
  const local = new FakeLocalReminders('granted');

  expect(await sendTestReminder(local, NOW)).toBe('sent');
  expect(local.tests).toEqual([testReminder(NOW)]);
});

test('the first time, it asks for permission and sends on a yes', async () => {
  const local = new FakeLocalReminders('undetermined', 'granted');

  expect(await sendTestReminder(local, NOW)).toBe('sent');
  expect(local.timesAsked).toBe(1);
});

test('with notifications off it is not sent, and says so', async () => {
  const declined = new FakeLocalReminders('undetermined', 'denied');
  const off = new FakeLocalReminders('denied');

  expect(await sendTestReminder(declined, NOW)).toBe('blocked');
  expect(await sendTestReminder(off, NOW)).toBe('blocked');
  expect([...declined.tests, ...off.tests]).toEqual([]);
});

test('where notifications are unavailable (the web) it is not sent', async () => {
  const local = new FakeLocalReminders('unavailable');

  expect(await sendTestReminder(local, NOW)).toBe('unavailable');
  expect(local.tests).toEqual([]);
});
