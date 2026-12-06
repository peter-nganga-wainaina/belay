import * as SecureStore from 'expo-secure-store';

import {
  parseWidgetPreferences,
  type WidgetPreferences,
  type WidgetPreferencesStore,
} from './widgetPreferences';

const KEY = 'belay.widget-preferences';

// The widget refreshes from a background task, which may run before the phone is unlocked
// again, so the preferences stay readable after the first unlock, as the session does.
const options = { keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY };

/** Widget preferences kept on this phone. */
export class SecureStoreWidgetPreferences implements WidgetPreferencesStore {
  async load(): Promise<WidgetPreferences> {
    try {
      return parseWidgetPreferences(await SecureStore.getItemAsync(KEY, options));
    } catch (caught) {
      console.error('Could not read the widget preferences; using the defaults', caught);
      return parseWidgetPreferences(null);
    }
  }

  async save(preferences: WidgetPreferences): Promise<void> {
    await SecureStore.setItemAsync(KEY, JSON.stringify(preferences), options);
  }
}
