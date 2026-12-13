import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { FlameStrip } from '@/components/FlameStrip';
import { FormError } from '@/components/FormScreen';
import { Icon } from '@/components/Icon';
import { PressButton } from '@/components/PressButton';
import { Screen } from '@/components/Screen';
import { useProfile } from '@/profile/useProfile';
import { restDaysNote } from '@/streaks/streakViews';
import { useStreak } from '@/streaks/useStreak';
import { useTheme } from '@/theme/useTheme';
import { canBuyFreeze, freezeShopMessage } from '@/xp/freezeShop';
import { useBuyFreeze, useXpWallet } from '@/xp/useXp';
import {
  FREEZE_COST,
  type FreezePurchaseStatus,
  formatXp,
  MAX_FREEZES_HELD,
  type XpWallet,
} from '@/xp/Xp';

/** Opened from the streak and XP pills: the streak, this week's flames, freezes and XP. */
export default function StreakSheet() {
  const palette = useTheme();
  const streak = useStreak();
  // Not waited on: the sheet is useful without them, and they fill in when they arrive.
  const wallet = useXpWallet();
  const profile = useProfile();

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
      {wallet.data ? (
        <>
          <FreezesCard
            restDaysLeft={streak.data.restDaysLeft}
            restDaysPerWeek={profile.data?.restDaysPerWeek}
            freezesHeld={wallet.data.freezesHeld}
          />
          <FreezeShop wallet={wallet.data} />
        </>
      ) : null}
    </Screen>
  );
}

function FreezesCard(props: {
  restDaysLeft: number;
  restDaysPerWeek: number | undefined;
  freezesHeld: number;
}) {
  const palette = useTheme();
  const ink = { color: palette.iceInk };
  const text = { color: palette.iceText };
  const slots = Array.from({ length: MAX_FREEZES_HELD }, (_, index) => index < props.freezesHeld);
  return (
    <View accessibilityLabel="Freezes" style={[styles.card, { backgroundColor: palette.iceSoft }]}>
      <AppText weight="bold" size={17} style={ink}>
        Freezes
      </AppText>
      <View style={styles.line}>
        <View style={styles.grow}>
          <AppText weight="semibold" size={15}>
            Rest days
          </AppText>
          <AppText size={13} style={text}>
            Free every week, back on Monday
          </AppText>
        </View>
        <AppText weight="bold" size={15} style={ink}>
          {props.restDaysPerWeek === undefined
            ? `${props.restDaysLeft} left`
            : `${props.restDaysLeft} of ${props.restDaysPerWeek} left`}
        </AppText>
      </View>
      <View style={styles.line}>
        <View style={styles.grow}>
          <AppText weight="semibold" size={15}>
            Bought freezes
          </AppText>
          <AppText size={13} style={text}>
            Used once rest days run out
          </AppText>
        </View>
        <View
          accessible
          accessibilityLabel={`${props.freezesHeld} of ${MAX_FREEZES_HELD} freezes held`}
          style={styles.slots}
        >
          {slots.map((held, index) => (
            <Icon key={index} name="flame" color={held ? palette.ice : palette.off} size={26} />
          ))}
        </View>
      </View>
    </View>
  );
}

function FreezeShop({ wallet }: { wallet: XpWallet }) {
  const palette = useTheme();
  const buy = useBuyFreeze();
  // The last purchase's outcome, so the message can say a freeze was just added.
  const [last, setLast] = useState<FreezePurchaseStatus | null>(null);
  const onBuy = () => buy.mutate(undefined, { onSuccess: ({ status }) => setLast(status) });
  return (
    <View style={[styles.card, styles.shop, { borderColor: palette.line }]}>
      <View style={styles.line}>
        <View style={styles.balance}>
          <Icon name="bolt" color={palette.accent} size={20} />
          <AppText weight="bold" size={22} style={{ color: palette.accent }}>
            {formatXp(wallet.balance)} XP
          </AppText>
        </View>
        <AppText muted size={13}>
          {formatXp(wallet.earned)} earned in all
        </AppText>
      </View>
      <PressButton
        label={`Buy a freeze · ${FREEZE_COST} XP`}
        onPress={onBuy}
        disabled={!canBuyFreeze(wallet) || buy.isPending}
      />
      {buy.isError ? (
        <FormError message="Couldn't buy a freeze. Check your connection and try again." />
      ) : null}
      <AppText muted size={13} accessibilityLiveRegion="polite">
        {freezeShopMessage(wallet, last)}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  flame: { alignItems: 'center' },
  card: { borderRadius: 22, padding: 16, gap: 12 },
  shop: { borderWidth: 2, gap: 10 },
  line: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  grow: { flex: 1 },
  slots: { flexDirection: 'row', gap: 6 },
  balance: { flexDirection: 'row', alignItems: 'center', gap: 6 },
});
