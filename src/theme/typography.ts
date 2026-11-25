// Each Lexend weight is its own font file, so weight is chosen by family name rather than
// fontWeight (which Android ignores for custom fonts). The names match the exports of
// @expo-google-fonts/lexend, which the root layout loads.
export const fontFamily = {
  regular: 'Lexend_400Regular',
  medium: 'Lexend_500Medium',
  semibold: 'Lexend_600SemiBold',
  bold: 'Lexend_700Bold',
  extrabold: 'Lexend_800ExtraBold',
} as const;

export type FontWeight = keyof typeof fontFamily;
