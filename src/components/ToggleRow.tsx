import { Platform, StyleSheet, Switch, View } from 'react-native';

import { useTheme } from '@/theme/useTheme';

import { AppText } from './AppText';

// react-native-web colours the thumb with its own activeThumbColor while on (teal by default),
// ignoring thumbColor, so it's passed there too. Not in React Native's types.
const webOnThumb = (color: string) =>
  Platform.OS === 'web' ? ({ activeThumbColor: color } as object) : {};

type Props = {
  label: string;
  value: boolean;
  onChange: (value: boolean) => void;
  /** Shown but can't be switched, such as the last list left on. */
  disabled?: boolean;
};

export function ToggleRow({ label, value, onChange, disabled }: Props) {
  const palette = useTheme();
  return (
    <View style={styles.row}>
      <AppText weight="semibold" size={15} style={styles.label}>
        {label}
      </AppText>
      <Switch
        accessibilityLabel={label}
        value={value}
        disabled={disabled}
        accessibilityState={{ disabled }}
        onValueChange={onChange}
        trackColor={{ true: palette.accent, false: palette.off }}
        // Without this the thumb takes each platform's default colour.
        thumbColor={palette.onBrand}
        {...webOnThumb(palette.onBrand)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 48 },
  label: { flex: 1 },
});
