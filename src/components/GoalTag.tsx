import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme/useTheme';

import { AppText } from './AppText';
import { Icon } from './Icon';

/** "Shared" with an eye, or "Private" with a lock. */
export function GoalTag({ shared }: { shared: boolean }) {
  const palette = useTheme();
  return (
    <View style={styles.tag}>
      <Icon name={shared ? 'eye' : 'lock'} color={palette.muted} size={14} />
      <AppText muted weight="semibold" size={12}>
        {shared ? 'Shared' : 'Private'}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  tag: { flexDirection: 'row', alignItems: 'center', gap: 4 },
});
