import { StyleSheet, View } from 'react-native';

import { type ApkUpdate } from '@/release/AppUpdates';
import { useTheme } from '@/theme/useTheme';

import { AppText } from './AppText';
import { PressButton } from './PressButton';

type Props = { update: ApkUpdate; onUpdate: () => void; onLater: () => void };

/** Offers a newer Android build at the top of Today. */
export function AppUpdateBanner({ update, onUpdate, onLater }: Props) {
  const palette = useTheme();
  return (
    <View accessibilityLabel="App update" style={[styles.card, { backgroundColor: palette.soft }]}>
      <AppText weight="bold" size={16}>
        Belay {update.version} is ready
      </AppText>
      <AppText muted size={14}>
        Download it, then open the file to install. Your goals and habits stay as they are.
      </AppText>
      <View style={styles.buttons}>
        <View style={styles.button}>
          <PressButton label="Update" onPress={onUpdate} />
        </View>
        <View style={styles.button}>
          <PressButton label="Later" variant="ghost" onPress={onLater} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 20, padding: 16, gap: 6 },
  buttons: { flexDirection: 'row', gap: 10, marginTop: 6 },
  button: { flex: 1 },
});
