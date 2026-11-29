/** A phone's Expo push token: where the push sender reaches this phone. */
export type PhonePushToken = { token: string; platform: 'ios' | 'android' };

/** The signed-in user's registered phones. */
export interface PushTokenRepository {
  /** Registers this phone for the user, taking it from anyone else signed in on it before. */
  register(phone: PhonePushToken): Promise<void>;
  /** Stops pushes to this phone for the user, as signing out does. */
  unregister(token: string): Promise<void>;
}

/** This phone's push token, from the operating system through Expo. */
export interface PushTokenSource {
  /** Null where there is none: the web, a simulator, or Expo Go on Android. */
  current(): Promise<PhonePushToken | null>;
}

const EXPO_PUSH_TOKEN = /^Expo(nent)?PushToken\[.+\]$/;

/** Throws on a token the database would refuse. */
export function checkPhonePushToken({ token, platform }: PhonePushToken): void {
  if (!EXPO_PUSH_TOKEN.test(token) || !['ios', 'android'].includes(platform)) {
    throw new Error(`Not an Expo push token from a phone: ${token}`);
  }
}
