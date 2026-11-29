import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { FlameStrip } from '@/components/FlameStrip';
import { FormError } from '@/components/FormScreen';
import { Icon } from '@/components/Icon';
import { Screen } from '@/components/Screen';
import { restDaysNote } from '@/streaks/streakViews';
import { useStreak } from '@/streaks/useStreak';
import { useTheme } from '@/theme/useTheme';
import { useXp } from '@/xp/useXp';

/** Opened from the streak pill: the streak, this week's flames and how rest days work. */
export default function StreakSheet() {
  const palette = useTheme();
  const streak = useStreak();
  // Not waited on: the sheet is useful without it, and it fills in when it arrives.
  const xp = useXp();

  if (!streak.data) {
    return (
      <Screen title="Streak">
        {streak.isError ? (
          <FormError message="Couldn't load your streak. Check your connection and try again." />
        ) : (
          <AppText muted>Loading…</AppText>
        )}
      </Screen>
    );
  }

  return (
    <Screen title={`${streak.data.streak} day streak`}>
      <View style={styles.flame}>
        <Icon name="flame" color={palette.flame} size={84} />
      </View>
      <FlameStrip days={streak.data.days} />
      <AppText muted>{restDaysNote(streak.data.restDaysLeft)}</AppText>
      {xp.data !== undefined ? <AppText muted>{xp.data} XP earned so far</AppText> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flame: { alignItems: 'center' },
});
