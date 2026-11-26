import { StyleSheet, TextInput, type TextInputProps, View } from 'react-native';

import { fontFamily } from '@/theme/typography';
import { useTheme } from '@/theme/useTheme';

import { AppText } from './AppText';

type Props = Omit<TextInputProps, 'style'> & {
  label: string;
  /** Shown under the field, and read out with it. */
  problem?: string;
};

/** A labelled input in the prototype's style: soft fill, rounded, 50px tall. */
export function TextField({ label, problem, ...input }: Props) {
  const palette = useTheme();
  return (
    <View>
      <AppText weight="semibold" size={14} style={styles.label}>
        {label}
      </AppText>
      <TextInput
        accessibilityLabel={label}
        accessibilityHint={problem}
        placeholderTextColor={palette.muted}
        style={[
          styles.input,
          {
            color: palette.ink,
            backgroundColor: palette.soft,
            borderColor: problem ? palette.accent : palette.line,
          },
        ]}
        {...input}
      />
      {problem ? (
        <AppText size={13} style={[styles.problem, { color: palette.accent }]}>
          {problem}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  label: { marginBottom: 6 },
  input: {
    fontFamily: fontFamily.regular,
    fontSize: 16,
    borderWidth: 2,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    minHeight: 50,
  },
  problem: { marginTop: 6 },
});
