import { useColorScheme } from 'react-native';

import { type Palette, paletteFor } from './palette';

export function useTheme(): Palette {
  return paletteFor(useColorScheme());
}
