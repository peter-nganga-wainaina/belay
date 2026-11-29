import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme/useTheme';

import { AppText } from './AppText';
import { Icon, type IconName } from './Icon';
import { PressButton } from './PressButton';

type Props = {
  icon: IconName;
  title: string;
  message: string;
  action?: { label: string; onPress: () => void };
};

/** What a screen shows with nothing on it yet: the prototype's soft card with a big round icon. */
export function EmptyState({ icon, title, message, action }: Props) {
  const palette = useTheme();
  return (
    <View style={[styles.card, { backgroundColor: palette.soft }]}>
      <View
        style={[
          styles.badge,
          { backgroundColor: palette.maroon, borderBottomColor: palette.maroonShadow },
        ]}
      >
        <Icon name={icon} color={palette.onBrand} size={32} />
      </View>
      <AppText accessibilityRole="header" weight="bold" size={18} style={styles.centred}>
        {title}
      </AppText>
      <AppText muted size={14} style={styles.centred}>
        {message}
      </AppText>
      {action ? (
        <View style={styles.action}>
          <PressButton label={action.label} onPress={action.onPress} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { alignItems: 'center', borderRadius: 26, padding: 28, gap: 4 },
  // The thick bottom border is the prototype's solid shadow, as on buttons.
  badge: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: 5,
    marginBottom: 6,
  },
  centred: { textAlign: 'center' },
  action: { alignSelf: 'stretch', marginTop: 14 },
});
