import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { BackLink } from '@/components/BackLink';
import { FormError } from '@/components/FormScreen';
import { Screen } from '@/components/Screen';
import { ToggleRow } from '@/components/ToggleRow';
import { useTheme } from '@/theme/useTheme';
import {
  isOnlyCategory,
  type WidgetCategory,
  type WidgetPreferences,
  withCategory,
} from '@/widget/widgetPreferences';
import { useSaveWidgetPreferences, useWidgetPreferences } from '@/widget/useWidgetPreferences';

const CHOICES: { category: WidgetCategory; label: string; note: string }[] = [
  { category: 'tasks', label: 'To-dos', note: 'Open to-dos, soonest due first.' },
  { category: 'habits', label: 'Habits', note: 'Every-day and this-week habits not yet done.' },
  { category: 'goalSteps', label: 'Next goal steps', note: 'The next camp on each goal.' },
];

/** Settings › Home-screen widget: which of Today's lists the widget shows. */
export default function WidgetSettingsScreen() {
  const palette = useTheme();
  const saved = useWidgetPreferences();
  const save = useSaveWidgetPreferences();
  // While a save is on its way, the switches show the choice just made.
  const preferences = save.isPending ? save.variables : saved.data;

  return (
    <Screen
      title="Home-screen widget"
      subtitle="Pick what the widget lists. It shows only what's still left today."
      above={<BackLink label="Settings" fallback="/settings" />}
    >
      {save.isError ? <FormError message="That didn't save. Try again." /> : null}
      {preferences ? (
        <Choices preferences={preferences} onChange={(next) => save.mutate(next)} />
      ) : (
        <ActivityIndicator accessibilityLabel="Loading" color={palette.accent} />
      )}
      <View style={[styles.help, { backgroundColor: palette.soft }]}>
        <AppText weight="semibold" size={14}>
          Adding the widget
        </AppText>
        <AppText muted size={13}>
          Touch and hold an empty spot on your home screen, tap Widgets, find Belay and drag Today
          onto the screen. Tapping it opens Belay.
        </AppText>
      </View>
    </Screen>
  );
}

type ChoicesProps = {
  preferences: WidgetPreferences;
  onChange: (preferences: WidgetPreferences) => void;
};

function Choices({ preferences, onChange }: ChoicesProps) {
  return (
    <View style={styles.choices}>
      {CHOICES.map(({ category, label, note }) => {
        const isOnly = isOnlyCategory(preferences, category);
        return (
          <View key={category}>
            <ToggleRow
              label={label}
              value={preferences[category]}
              disabled={isOnly}
              onChange={(isOn) => onChange(withCategory(preferences, category, isOn))}
            />
            <AppText muted size={13}>
              {isOnly ? `${note} One list always stays on.` : note}
            </AppText>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  choices: { gap: 10 },
  help: { borderRadius: 16, padding: 14, gap: 4 },
});
