import { type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useTheme } from '@/theme/useTheme';

import { AppText } from './AppText';
import { PressButton } from './PressButton';

type Props = {
  /** The big picture at the top: a flame or a flag. */
  art: ReactNode;
  title: string;
  message: string;
  onContinue: () => void;
  children?: ReactNode;
};

/** The full-screen maroon moment for the big wins, as the prototype's streak screen. */
export function CelebrationScreen({ art, title, message, onContinue, children }: Props) {
  const palette = useTheme();
  const onBrand = { color: palette.onBrand };
  return (
    <SafeAreaView style={[styles.root, { backgroundColor: palette.maroon }]}>
      <View style={styles.content}>
        {art}
        <AppText accessibilityRole="header" weight="bold" size={24} style={[onBrand, styles.title]}>
          {title}
        </AppText>
        <AppText size={16} style={[onBrand, styles.message]}>
          {message}
        </AppText>
        {children}
        <View style={styles.button}>
          <PressButton label="Continue" variant="white" onPress={onContinue} />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 30 },
  title: { marginTop: 4, marginBottom: 6, textAlign: 'center' },
  message: { opacity: 0.85, maxWidth: 260, textAlign: 'center', marginBottom: 22 },
  button: { width: '100%', maxWidth: 300, marginTop: 28 },
});
