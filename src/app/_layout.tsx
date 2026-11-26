import {
  Lexend_400Regular,
  Lexend_500Medium,
  Lexend_600SemiBold,
  Lexend_700Bold,
  Lexend_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/lexend';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { appAuthService } from '@/auth/appAuthService';
import { AuthProvider, useAuth } from '@/auth/AuthProvider';
import { useTheme } from '@/theme/useTheme';

// Keep the splash screen up until Lexend and the saved session are ready, so text never flashes
// in a fallback font and signed-in users never glimpse the sign-in screen.
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  return (
    <AuthProvider service={appAuthService()}>
      <RootStack />
    </AuthProvider>
  );
}

function RootStack() {
  const palette = useTheme();
  const { state } = useAuth();
  const [fontsLoaded, fontError] = useFonts({
    Lexend_400Regular,
    Lexend_500Medium,
    Lexend_600SemiBold,
    Lexend_700Bold,
    Lexend_800ExtraBold,
  });
  const isReady = (fontsLoaded || !!fontError) && state.status !== 'loading';

  useEffect(() => {
    if (fontError)
      console.error('Lexend failed to load; falling back to the system font.', fontError);
  }, [fontError]);

  useEffect(() => {
    if (isReady) SplashScreen.hideAsync();
  }, [isReady]);

  if (!isReady) return null;

  const isSignedIn = state.status === 'signedIn';
  return (
    <>
      <StatusBar style="auto" />
      <Stack
        screenOptions={{ headerShown: false, contentStyle: { backgroundColor: palette.ground } }}
      >
        <Stack.Protected guard={isSignedIn} redirectTo="/sign-in">
          <Stack.Screen name="(tabs)" />
          <Stack.Screen
            name="add"
            options={{ presentation: 'formSheet', sheetGrabberVisible: true }}
          />
        </Stack.Protected>
        <Stack.Protected guard={!isSignedIn} redirectTo="/">
          <Stack.Screen name="(auth)" />
        </Stack.Protected>
      </Stack>
    </>
  );
}
