import { StyleSheet, Switch, View } from 'react-native';

import { useTheme } from '@/theme/useTheme';

import { AppText } from './AppText';

type Props = { label: string; value: boolean; onChange: (value: boolean) => void };

export function ToggleRow({ label, value, onChange }: Props) {
  const palette = useTheme();
  return (
    <View style={styles.row}>
      <AppText weight="semibold" size={15} style={styles.label}>
        {label}
      </AppText>
      <Switch
        accessibilityLabel={label}
        value={value}
        onValueChange={onChange}
        trackColor={{ true: palette.accent, false: palette.off }}
        // Without this the thumb takes each platform's default colour.
        thumbColor={palette.onBrand}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 48 },
  label: { flex: 1 },
});
