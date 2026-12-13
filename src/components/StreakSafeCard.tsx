import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme/useTheme';

import { AppText } from './AppText';
import { Icon } from './Icon';

type Props = { message: string; onDismiss: () => void };

/** Today's one-off note that a rest day or freeze kept the streak going. */
export function StreakSafeCard({ message, onDismiss }: Props) {
  const palette = useTheme();
  return (
    <View
      accessibilityLabel="Your streak is safe"
      style={[styles.card, { backgroundColor: palette.iceSoft }]}
    >
      <Icon name="flame" color={palette.ice} size={34} />
      <View style={styles.words}>
        <AppText weight="bold" size={16} style={{ color: palette.iceInk }}>
          Your streak is safe
        </AppText>
        <AppText size={14} style={{ color: palette.iceText }}>
          {message}
        </AppText>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Got it"
          onPress={onDismiss}
          style={[styles.button, { backgroundColor: palette.iceInk }]}
        >
          <AppText weight="bold" size={14} style={{ color: palette.ground }}>
            Got it
          </AppText>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, padding: 14, borderRadius: 20 },
  words: { flex: 1, gap: 6 },
  button: {
    alignSelf: 'flex-start',
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 16,
    borderRadius: 99,
    marginTop: 4,
  },
});
