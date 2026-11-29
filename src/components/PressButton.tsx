import { type GestureResponderEvent, Pressable, StyleSheet } from 'react-native';

import { type Palette } from '@/theme/palette';
import { useTheme } from '@/theme/useTheme';

import { AppText } from './AppText';

type Variant = 'maroon' | 'flame' | 'ghost' | 'white';

type Props = {
  label: string;
  onPress: (event: GestureResponderEvent) => void;
  variant?: Variant;
  disabled?: boolean;
};

// The "3D" look: a solid shadow under the button that collapses as the button sinks on press.
const SHADOW_DEPTH = 4;

function colorsFor(variant: Variant, palette: Palette) {
  switch (variant) {
    case 'maroon':
      return { face: palette.maroon, shadow: palette.maroonShadow, text: palette.onBrand };
    case 'flame':
      return { face: palette.flame, shadow: palette.flameShadow, text: palette.onBrand };
    case 'ghost':
      return { face: palette.soft, shadow: palette.off, text: palette.ink };
    // For use on a maroon card.
    case 'white':
      return { face: palette.onBrand, shadow: '#d9b9c4', text: palette.maroon };
  }
}

export function PressButton({ label, onPress, variant = 'maroon', disabled = false }: Props) {
  const colors = colorsFor(variant, useTheme());
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: colors.face,
          // A bottom border stands in for the CSS box-shadow: it renders the same on iOS,
          // Android and web, where real shadows differ per platform.
          borderBottomColor: colors.shadow,
          borderBottomWidth: pressed ? 0 : SHADOW_DEPTH,
          marginTop: pressed ? SHADOW_DEPTH : 0,
          opacity: disabled ? 0.5 : 1,
        },
      ]}
    >
      <AppText weight="bold" style={{ color: colors.text }}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 48,
    borderRadius: 16,
    paddingHorizontal: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
