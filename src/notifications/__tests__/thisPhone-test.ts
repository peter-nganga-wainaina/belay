import { type NotificationPermission } from '../LocalReminders';
import { FakeLocalReminders } from '../FakeLocalReminders';
import { FakePushTokenStore } from '../FakePushTokenStore';
import { type PhonePushToken } from '../PushTokens';
import { type Reminder } from '../reminderPlan';
import { forgetThisPhone, registerThisPhone } from '../thisPhone';

const PHONE: PhonePushToken = { token: 'ExponentPushToken[phone]', platform: 'android' };
const READ: Reminder = { id: 'r', at: new Date(), title: 'Time for “Read”', body: '' };

function setUp(permission: NotificationPermission, token: PhonePushToken | null = PHONE) {
  const store = new FakePushTokenStore();
  const phone = {
    notifications: new FakeLocalReminders(permission, 'granted'),
    pushToken: { current: async () => token },
    pushTokens: store.repositoryFor('alex'),
  };
  return { store, phone };
}

describe('registerThisPhone', () => {
  test("with a partner and permission, the phone's token is registered", async () => {
    const { store, phone } = setUp('granted');

    await registerThisPhone(phone, { isPartnered: true });

    expect(store.ownersOf(PHONE.token)).toEqual(['alex']);
  });

  test('with a partner, the user is asked for permission the first time', async () => {
    const { store, phone } = setUp('undetermined');

    await registerThisPhone(phone, { isPartnered: true });

    expect(phone.notifications.timesAsked).toBe(1);
    expect(store.ownersOf(PHONE.token)).toEqual(['alex']);
  });

  test('without a partner there is no one to push from, so nothing is asked or registered', async () => {
    const { store, phone } = setUp('undetermined');

    await registerThisPhone(phone, { isPartnered: false });

    expect(phone.notifications.timesAsked).toBe(0);
    expect(store.ownersOf(PHONE.token)).toEqual([]);
  });

  test('with notifications turned off, nothing is registered', async () => {
    const { store, phone } = setUp('denied');

    await registerThisPhone(phone, { isPartnered: true });

    expect(store.ownersOf(PHONE.token)).toEqual([]);
  });

  test('a phone without a push token (the web, Expo Go on Android) registers nothing', async () => {
    const { store, phone } = setUp('granted', null);

    await expect(registerThisPhone(phone, { isPartnered: true })).resolves.toBeUndefined();
    expect(store.ownersOf(PHONE.token)).toEqual([]);
  });
});

describe('forgetThisPhone', () => {
  test("removes the phone's token and its waiting reminders", async () => {
    const { store, phone } = setUp('granted');
    await registerThisPhone(phone, { isPartnered: true });
    phone.notifications.waiting = [READ];

    await forgetThisPhone(phone);

    expect(store.ownersOf(PHONE.token)).toEqual([]);
    expect(phone.notifications.waiting).toEqual([]);
  });

  test('never asks for permission', async () => {
    const { phone } = setUp('undetermined');

    await forgetThisPhone(phone);

    expect(phone.notifications.timesAsked).toBe(0);
  });
});
