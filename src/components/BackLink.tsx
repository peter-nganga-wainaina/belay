import { type Href, router } from 'expo-router';
import { Pressable, StyleSheet } from 'react-native';

import { useTheme } from '@/theme/useTheme';

import { AppText } from './AppText';
import { Icon } from './Icon';

type Props = {
  /** What the link says, such as "Settings". */
  label: string;
  /** Where to go when there's nothing to go back to, such as after opening a link. */
  fallback: Href;
};

/** "‹ Settings": goes back a screen, for the top of a screen pushed onto a tab. */
export function BackLink({ label, fallback }: Props) {
  const palette = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Back to ${label}`}
      onPress={() => (router.canGoBack() ? router.back() : router.replace(fallback))}
      style={styles.back}
    >
      <Icon name="back" color={palette.accent} size={20} />
      <AppText weight="semibold" size={15} style={{ color: palette.accent }}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  back: { flexDirection: 'row', alignItems: 'center', gap: 2, minHeight: 44 },
});
