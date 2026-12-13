import { claudeSummary, notificationsSummary, partnerSummary } from '../summaries';

const quietHours = { start: '22:00', end: '07:00' };

test('the notifications summary gives the check-in time while reminders are on', () => {
  expect(notificationsSummary({ remindersOn: true, checkInAt: '20:30', quietHours })).toBe(
    'Reminders on · check-in 20:30',
  );
  expect(notificationsSummary({ remindersOn: true, checkInAt: '20:30:00', quietHours })).toBe(
    'Reminders on · check-in 20:30',
  );
});

test('the notifications summary says when reminders are off', () => {
  expect(notificationsSummary({ remindersOn: false, checkInAt: '20:30', quietHours })).toBe(
    'Reminders off',
  );
});

test('the partner summary follows the partnership', () => {
  expect(partnerSummary({ status: 'none' })).toBe('Not paired yet');
  expect(partnerSummary({ status: 'inviting', code: 'K7QM-2XPA', expiresAt: new Date() })).toBe(
    'Invite code waiting',
  );
  expect(
    partnerSummary({ status: 'partnered', partner: { id: 'b', name: 'Sam' }, since: new Date() }),
  ).toBe('Paired with Sam');
});

test('the Claude summary gives what it may do only while connected', () => {
  expect(claudeSummary({ isConnected: false, access: 'full' })).toBe('Not connected');
  expect(claudeSummary({ isConnected: true, access: 'readOnly' })).toBe('Connected · read-only');
  expect(claudeSummary({ isConnected: true, access: 'full' })).toBe('Connected · full access');
});
