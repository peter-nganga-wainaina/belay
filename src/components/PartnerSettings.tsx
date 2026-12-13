import { useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { type Partnership } from '@/partnership/Partnership';
import {
  partnershipErrorMessage,
  useChangePartnership,
  usePartnership,
} from '@/partnership/usePartnership';
import { useTheme } from '@/theme/useTheme';

import { AppText } from './AppText';
import { FormError } from './FormScreen';
import { PressButton } from './PressButton';
import { TextField } from './TextField';

/** The Partner page of Settings: make or enter an invite code, or leave the partnership. */
export function PartnerSettings() {
  const palette = useTheme();
  const partnership = usePartnership();
  const change = useChangePartnership();

  return (
    <View style={styles.section}>
      {partnership.isError ? (
        <>
          <FormError message="Couldn't load your partner. Check your connection and try again." />
          <PressButton label="Try again" variant="ghost" onPress={() => partnership.refetch()} />
        </>
      ) : partnership.data ? (
        <PartnershipState partnership={partnership.data} change={change} />
      ) : (
        <ActivityIndicator accessibilityLabel="Loading" color={palette.accent} />
      )}
      {change.isError ? <FormError message={partnershipErrorMessage(change.error)} /> : null}
    </View>
  );
}

type StateProps = {
  partnership: Partnership;
  change: ReturnType<typeof useChangePartnership>;
};

function PartnershipState({ partnership, change }: StateProps) {
  switch (partnership.status) {
    case 'none':
      return (
        <>
          <AppText muted size={14}>
            Belay works best with a partner. Make a code to send them, or enter theirs.
          </AppText>
          <PressButton
            label="Make an invite code"
            disabled={change.isPending}
            onPress={() => change.mutate({ kind: 'invite' })}
          />
          <JoinWithCode change={change} />
        </>
      );
    case 'inviting':
      return (
        <>
          <AppText muted size={14}>
            Your invite code
          </AppText>
          <AppText
            accessibilityLabel="Your invite code"
            selectable
            weight="bold"
            size={28}
            style={styles.code}
          >
            {partnership.code}
          </AppText>
          <AppText muted size={14}>
            Send it to your partner to enter in their Settings. It works once, for 7 days.
          </AppText>
          <View style={styles.row}>
            <PressButton
              label="Make a new code"
              variant="ghost"
              disabled={change.isPending}
              onPress={() => change.mutate({ kind: 'invite' })}
            />
            <PressButton
              label="Cancel invite"
              variant="ghost"
              disabled={change.isPending}
              onPress={() => change.mutate({ kind: 'leave' })}
            />
          </View>
          <JoinWithCode change={change} />
        </>
      );
    case 'partnered':
      return <Partnered partnerName={partnership.partner.name} change={change} />;
  }
}

function JoinWithCode({ change }: Pick<StateProps, 'change'>) {
  const [code, setCode] = useState('');
  const canJoin = code.trim().length > 0 && !change.isPending;
  return (
    <>
      <TextField
        label="Partner's code"
        value={code}
        onChangeText={(text) => {
          setCode(text);
          change.reset();
        }}
        placeholder="e.g. K7QM-2XPA"
        autoCapitalize="characters"
        autoCorrect={false}
        returnKeyType="go"
        onSubmitEditing={() => canJoin && change.mutate({ kind: 'join', code })}
      />
      <PressButton
        label="Join"
        disabled={!canJoin}
        onPress={() => change.mutate({ kind: 'join', code })}
      />
    </>
  );
}

function Partnered({ partnerName, change }: { partnerName: string } & Pick<StateProps, 'change'>) {
  const [isLeaving, setIsLeaving] = useState(false);
  return (
    <>
      <AppText>You and {partnerName} keep each other going.</AppText>
      <AppText muted size={14}>
        If {partnerName} connects Claude to Belay, it can read what you share with them. What you
        keep private stays private.
      </AppText>
      {isLeaving ? (
        <>
          <AppText muted size={14}>
            Leave? You&apos;ll both stop seeing each other&apos;s shared things. Your own goals,
            habits and to-dos stay as they are.
          </AppText>
          <View style={styles.row}>
            <PressButton
              label="Yes, leave"
              disabled={change.isPending}
              onPress={() => change.mutate({ kind: 'leave' })}
            />
            <PressButton label="Stay" variant="ghost" onPress={() => setIsLeaving(false)} />
          </View>
        </>
      ) : (
        <PressButton
          label="Leave partnership"
          variant="ghost"
          onPress={() => {
            change.reset();
            setIsLeaving(true);
          }}
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  section: { gap: 10 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  code: { letterSpacing: 2 },
});
