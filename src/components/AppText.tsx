import { Text, type TextProps } from 'react-native';

import { type FontWeight, fontFamily } from '@/theme/typography';
import { useTheme } from '@/theme/useTheme';

type Props = TextProps & {
  weight?: FontWeight;
  size?: number;
  muted?: boolean;
};

/** Text in Lexend, coloured for the current light/dark scheme. */
export function AppText({ weight = 'regular', size = 16, muted = false, style, ...rest }: Props) {
  const palette = useTheme();
  return (
    <Text
      style={[
        {
          fontFamily: fontFamily[weight],
          fontSize: size,
          color: muted ? palette.muted : palette.ink,
        },
        style,
      ]}
      {...rest}
    />
  );
}
