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
import { QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';

import { AuthProvider, useAuth } from '@/auth/AuthProvider';
import { CelebrationProvider } from '@/celebrations/Celebration';
import { createQueryClient, refetchWhenAppReturns } from '@/lib/queryClient';
import { realServices } from '@/services/realServices';
import { ServicesContext } from '@/services/ServicesContext';
import { useTheme } from '@/theme/useTheme';
import { useHomeScreenWidgetSync } from '@/widget/useHomeScreenWidgetSync';

// Keep the splash screen up until Lexend and the saved session are ready, so text never flashes
// in a fallback font and signed-in users never glimpse the sign-in screen.
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [services] = useState(realServices);
  const [queryClient] = useState(createQueryClient);
  useEffect(refetchWhenAppReturns, []);
  return (
    <ServicesContext.Provider value={services}>
      <QueryClientProvider client={queryClient}>
        <AuthProvider service={services.auth}>
          <CelebrationProvider>
            <RootStack />
          </CelebrationProvider>
        </AuthProvider>
      </QueryClientProvider>
    </ServicesContext.Provider>
  );
}

function RootStack() {
  const palette = useTheme();
  const { state } = useAuth();
  const queryClient = useQueryClient();
  useHomeScreenWidgetSync();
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

  // Nothing cached for one user may show up for the next one on the same phone.
  useEffect(() => {
    if (state.status === 'signedOut') queryClient.clear();
  }, [state.status, queryClient]);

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
          <Stack.Screen
            name="camp"
            options={{ presentation: 'formSheet', sheetGrabberVisible: true }}
          />
          <Stack.Screen
            name="edit-goal"
            options={{ presentation: 'formSheet', sheetGrabberVisible: true }}
          />
          <Stack.Screen
            name="edit-habit"
            options={{ presentation: 'formSheet', sheetGrabberVisible: true }}
          />
          <Stack.Screen
            name="edit-task"
            options={{ presentation: 'formSheet', sheetGrabberVisible: true }}
          />
          <Stack.Screen
            name="streak"
            options={{ presentation: 'formSheet', sheetGrabberVisible: true }}
          />
          <Stack.Screen
            name="day-done"
            options={{ presentation: 'fullScreenModal', animation: 'fade' }}
          />
          <Stack.Screen
            name="summit"
            options={{ presentation: 'fullScreenModal', animation: 'fade' }}
          />
        </Stack.Protected>
        <Stack.Protected guard={!isSignedIn} redirectTo="/">
          <Stack.Screen name="(auth)" />
        </Stack.Protected>
      </Stack>
    </>
  );
}
