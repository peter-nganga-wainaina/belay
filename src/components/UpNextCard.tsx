import { Pressable, StyleSheet, View } from 'react-native';

import { pointOf, type ScreenPoint } from '@/celebrations/Celebration';
import { UP_NEXT_KIND_LABELS, type UpNextItem } from '@/today/upNext';
import { useTheme } from '@/theme/useTheme';

import { AppText } from './AppText';
import { Icon } from './Icon';
import { PressButton } from './PressButton';

type Props = {
  item: UpNextItem;
  laterCount: number;
  isBusy: boolean;
  /** Given where Done was tapped, for the celebration. */
  onDone: (at?: ScreenPoint) => void;
  onNotNow: () => void;
  /** Left out where there's no calendar to open. */
  onCalendar?: () => void;
};

/** The one thing to do now, with Done, Calendar and Not now. */
export function UpNextCard({ item, laterCount, isBusy, onDone, onNotNow, onCalendar }: Props) {
  const palette = useTheme();
  const onCard = { color: palette.onBrand };
  return (
    <View
      accessibilityLabel="Up next"
      style={[
        styles.card,
        { backgroundColor: palette.maroon, borderBottomColor: palette.maroonShadow },
      ]}
    >
      <View style={styles.kind}>
        <Icon name="flame" color={palette.onBrand} size={16} />
        <AppText weight="semibold" size={13} style={[onCard, styles.faded]}>
          Up next · {UP_NEXT_KIND_LABELS[item.kind]}
        </AppText>
      </View>
      <AppText weight="bold" size={25} style={[onCard, styles.title]}>
        {item.title}
      </AppText>
      <AppText size={14} style={[onCard, styles.meta]}>
        {item.meta}
      </AppText>
      <View style={styles.buttons}>
        <View style={styles.button}>
          <PressButton
            label="Done"
            variant="white"
            disabled={isBusy}
            onPress={(event) => onDone(pointOf(event))}
          />
        </View>
        {onCalendar ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Calendar"
            onPress={onCalendar}
            style={[styles.button, styles.notNow, styles.withIcon]}
          >
            <Icon name="calendar" color={palette.onBrand} size={18} />
            <AppText weight="semibold" size={14} style={onCard}>
              Calendar
            </AppText>
          </Pressable>
        ) : null}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Not now"
          onPress={onNotNow}
          style={[styles.button, styles.notNow]}
        >
          <AppText weight="semibold" size={14} style={onCard}>
            Not now
          </AppText>
        </Pressable>
      </View>
      {laterCount > 0 ? (
        <AppText size={12} style={[onCard, styles.later]}>
          Just this one. {laterCount} more after it.
        </AppText>
      ) : null}
    </View>
  );
}

/** Shown in the card's place once everything for today is done. */
export function AllClearCard() {
  const palette = useTheme();
  return (
    <View style={[styles.allClear, { backgroundColor: palette.soft }]}>
      <View
        style={[
          styles.bigCheck,
          { backgroundColor: palette.maroon, borderBottomColor: palette.maroonShadow },
        ]}
      >
        <Icon name="check" color={palette.onBrand} size={32} />
      </View>
      <AppText weight="bold" size={18}>
        All clear for today
      </AppText>
      <AppText muted size={14}>
        Nothing left. Enjoy the rest of your day.
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  // The thick bottom border is the prototype's solid shadow, as on buttons.
  card: { borderRadius: 26, padding: 20, paddingBottom: 16, borderBottomWidth: 6 },
  kind: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  faded: { opacity: 0.8 },
  title: { lineHeight: 28, letterSpacing: -0.5, marginTop: 8, marginBottom: 6 },
  meta: { opacity: 0.85, marginBottom: 18 },
  buttons: { flexDirection: 'row', gap: 8 },
  button: { flex: 1 },
  notNow: {
    minHeight: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  withIcon: { flexDirection: 'row', gap: 6 },
  later: { opacity: 0.7, marginTop: 12 },
  allClear: { alignItems: 'center', borderRadius: 26, padding: 28, gap: 4 },
  bigCheck: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: 5,
    marginBottom: 6,
  },
});
