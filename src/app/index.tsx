import { StyleSheet, Text, View } from 'react-native';

import { fontFamily } from '@/theme/typography';
import { useTheme } from '@/theme/useTheme';

export default function Home() {
  const palette = useTheme();
  return (
    <View style={[styles.root, { backgroundColor: palette.ground }]}>
      <Text style={[styles.title, { color: palette.accent }]}>Belay</Text>
      <Text style={[styles.tagline, { color: palette.muted }]}>Hold the rope for each other.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 6 },
  title: { fontFamily: fontFamily.bold, fontSize: 32 },
  tagline: { fontFamily: fontFamily.regular, fontSize: 15 },
});
