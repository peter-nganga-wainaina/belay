import { type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useTheme } from '@/theme/useTheme';

import { AppText } from './AppText';

type Props = { title: string; subtitle?: string; children: ReactNode };

/** A full-screen form outside the tabs (sign-in and friends), kept clear of the keyboard. */
export function FormScreen({ title, subtitle, children }: Props) {
  const palette = useTheme();
  return (
    <SafeAreaView style={[styles.root, { backgroundColor: palette.ground }]}>
      <KeyboardAvoidingView
        style={styles.root}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <AppText accessibilityRole="header" weight="bold" size={28} style={styles.title}>
            {title}
          </AppText>
          {subtitle ? (
            <AppText muted size={15}>
              {subtitle}
            </AppText>
          ) : null}
          <View style={styles.body}>{children}</View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

/** An error for the whole form, announced by screen readers when it appears. */
export function FormError({ message }: { message: string | null }) {
  const palette = useTheme();
  if (!message) return null;
  return (
    <AppText
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      size={14}
      style={[styles.error, { color: palette.accent, backgroundColor: palette.soft }]}
    >
      {message}
    </AppText>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 24, paddingTop: 48, flexGrow: 1 },
  title: { letterSpacing: -0.5, marginBottom: 6 },
  body: { marginTop: 24, gap: 16 },
  error: { padding: 12, borderRadius: 12, overflow: 'hidden' },
});
