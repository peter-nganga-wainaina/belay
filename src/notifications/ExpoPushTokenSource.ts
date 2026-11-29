import Constants from 'expo-constants';
import { getExpoPushTokenAsync } from 'expo-notifications';
import { Platform } from 'react-native';

import { type PhonePushToken, type PushTokenSource } from './PushTokens';

/** This phone's Expo push token. Checked on a phone, not in unit tests. */
export class ExpoPushTokenSource implements PushTokenSource {
  async current(): Promise<PhonePushToken | null> {
    if (Platform.OS !== 'ios' && Platform.OS !== 'android') return null;
    try {
      // Expo issues tokens per EAS project, so it needs the project's id from app.json.
      const projectId = Constants.expoConfig?.extra?.eas?.projectId;
      const { data } = await getExpoPushTokenAsync({ projectId });
      return { token: data, platform: Platform.OS };
    } catch (error) {
      // Expected in Expo Go on Android and on simulators: no pushes, everything else works.
      console.warn('This phone has no push token, so it will not get pushes', error);
      return null;
    }
  }
}
