import { type ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useTheme } from '@/theme/useTheme';

import { AppText } from './AppText';

type Props = {
  title: string;
  /** Shown above the title, such as a back button. */
  above?: ReactNode;
  subtitle?: string;
  /** Shown at the end of the title row, such as the streak pill. */
  trailing?: ReactNode;
  children?: ReactNode;
};

/** A tab screen: safe-area aware, scrollable, with the prototype's heading style. */
export function Screen({ title, above, subtitle, trailing, children }: Props) {
  const palette = useTheme();
  return (
    <SafeAreaView edges={['top']} style={[styles.root, { backgroundColor: palette.ground }]}>
      <ScrollView contentContainerStyle={styles.content}>
        {above}
        <View style={styles.titleRow}>
          <View style={styles.heading}>
            <AppText accessibilityRole="header" weight="bold" size={26} style={styles.title}>
              {title}
            </AppText>
            {subtitle ? (
              <AppText muted size={14}>
                {subtitle}
              </AppText>
            ) : null}
          </View>
          {trailing}
        </View>
        <View style={styles.body}>{children}</View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 18 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  heading: { flex: 1 },
  title: { letterSpacing: -0.5, marginTop: 2 },
  body: { marginTop: 18, gap: 14 },
});
