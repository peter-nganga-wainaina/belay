import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { PressButton } from '@/components/PressButton';
import { useTheme } from '@/theme/useTheme';

export default function Home() {
  const palette = useTheme();
  return (
    <View style={[styles.root, { backgroundColor: palette.ground }]}>
      <AppText weight="bold" size={32} style={{ color: palette.accent }}>
        Belay
      </AppText>
      <AppText muted size={15}>
        Hold the rope for each other.
      </AppText>
      <View style={styles.buttons}>
        <PressButton label="Done" onPress={() => {}} />
        <PressButton label="Keep the streak" variant="flame" onPress={() => {}} />
        <PressButton label="Not now" variant="ghost" onPress={() => {}} />
        <PressButton label="Can't tap me" onPress={() => {}} disabled />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 6, padding: 18 },
  buttons: { alignSelf: 'stretch', gap: 14, marginTop: 24 },
});
