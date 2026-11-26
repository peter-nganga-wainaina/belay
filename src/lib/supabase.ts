import { createClient, processLock } from '@supabase/supabase-js';
import * as SecureStore from 'expo-secure-store';
import { AppState, Platform } from 'react-native';

import { ChunkedSecureStorage } from '@/auth/ChunkedSecureStorage';

function requireEnv(name: string, value: string | undefined): string {
  if (!value) throw new Error(`${name} is not set. See .env.`);
  return value;
}

// Expo inlines EXPO_PUBLIC_ variables at build time, so they must be read by their full name.
const url = requireEnv('EXPO_PUBLIC_SUPABASE_URL', process.env.EXPO_PUBLIC_SUPABASE_URL);
const publishableKey = requireEnv(
  'EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY',
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
);

// SecureStore's default (WHEN_UNLOCKED) would hide the session from background tasks such as
// the evening app-icon update. THIS_DEVICE_ONLY keeps tokens out of backups and restores.
const keychainOptions = { keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY };

// iOS Keychain and Android Keystore entries can fail above about 2 KB.
const KEYCHAIN_CHUNK_LENGTH = 1800;

const secureStorage = new ChunkedSecureStorage(
  {
    getItem: (key) => SecureStore.getItemAsync(key, keychainOptions),
    setItem: (key, value) => SecureStore.setItemAsync(key, value, keychainOptions),
    removeItem: (key) => SecureStore.deleteItemAsync(key, keychainOptions),
  },
  KEYCHAIN_CHUNK_LENGTH,
);

export const supabase = createClient(url, publishableKey, {
  auth: {
    // The web build is only a development preview; it keeps Supabase's default localStorage.
    ...(Platform.OS === 'web' ? {} : { storage: secureStorage, lock: processLock }),
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

// On mobile, Supabase can only refresh the session while the app runs, so refreshing follows
// the app into the foreground and pauses in the background.
if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}
