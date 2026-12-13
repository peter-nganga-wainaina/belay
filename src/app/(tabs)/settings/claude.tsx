import { useState } from 'react';
import { ActivityIndicator, Platform, Share, StyleSheet, View } from 'react-native';

import {
  type ClaudeAccess,
  type ClaudeConnection,
  type ClaudeSetup,
} from '@/claude/ClaudeConnection';
import { useChangeClaudeConnection, useClaudeConnection } from '@/claude/useClaudeConnection';
import { AppText } from '@/components/AppText';
import { BackLink } from '@/components/BackLink';
import { ChoiceChips } from '@/components/ChoiceChips';
import { FormError } from '@/components/FormScreen';
import { PressButton } from '@/components/PressButton';
import { Screen } from '@/components/Screen';
import { useServices } from '@/services/ServicesContext';
import { useTheme } from '@/theme/useTheme';

const ACCESS_CHOICES: { label: string; value: ClaudeAccess }[] = [
  { label: 'Read-only', value: 'readOnly' },
  { label: 'Full access', value: 'full' },
];

const ACCESS_NOTES: Record<ClaudeAccess, string> = {
  readOnly: 'Claude can see what you see, but changes nothing.',
  full: 'Claude can also tick things off, add and edit for you. It can never delete, nudge your partner or change settings.',
};

/** Settings › Claude: how to connect it, then what it may do and how to disconnect it. */
export default function ClaudeSettingsScreen() {
  const palette = useTheme();
  const { claudeSetup } = useServices();
  const connection = useClaudeConnection();

  return (
    <Screen
      title="Claude"
      subtitle="Ask Claude what's left today, or how your goals are going."
      above={<BackLink label="Settings" fallback="/settings" />}
    >
      {connection.isError ? (
        <>
          <FormError message="Couldn't check on Claude. Check your connection and try again." />
          <PressButton label="Try again" variant="ghost" onPress={() => connection.refetch()} />
        </>
      ) : !connection.data ? (
        <ActivityIndicator accessibilityLabel="Loading" color={palette.accent} />
      ) : connection.data.isConnected ? (
        <Connected connection={connection.data} />
      ) : claudeSetup ? (
        <HowToConnect setup={claudeSetup} />
      ) : (
        <AppText muted>Claude can&apos;t connect to Belay yet.</AppText>
      )}
    </Screen>
  );
}

function Connected({ connection }: { connection: ClaudeConnection }) {
  const change = useChangeClaudeConnection();
  const [isDisconnecting, setIsDisconnecting] = useState(false);
  // While a save is on its way, show the choice just made.
  const access =
    change.isPending && change.variables.kind === 'access'
      ? change.variables.access
      : connection.access;

  return (
    <View style={styles.section}>
      <AppText>Claude is connected to your Belay.</AppText>
      <ChoiceChips
        label="What Claude can do"
        choices={ACCESS_CHOICES}
        selected={access}
        onSelect={(next) => change.mutate({ kind: 'access', access: next })}
      />
      <AppText muted size={14}>
        {ACCESS_NOTES[access]}
      </AppText>
      <AppText muted size={14}>
        It sees your goals, habits and to-dos, private ones included, and what your partner shares
        with you.
      </AppText>
      {change.isError ? <FormError message="That didn't save. Try again." /> : null}
      {isDisconnecting ? (
        <>
          <AppText muted size={14}>
            Disconnect? Claude loses access straight away. What it has already read stays in your
            chats.
          </AppText>
          <View style={styles.row}>
            <PressButton
              label="Yes, disconnect"
              disabled={change.isPending}
              onPress={() => change.mutate({ kind: 'disconnect' })}
            />
            <PressButton
              label="Keep connected"
              variant="ghost"
              onPress={() => setIsDisconnecting(false)}
            />
          </View>
        </>
      ) : (
        <PressButton
          label="Disconnect Claude"
          variant="ghost"
          onPress={() => setIsDisconnecting(true)}
        />
      )}
    </View>
  );
}

const stepsFor = ({ address, clientId }: ClaudeSetup) => [
  { text: 'On a computer, open claude.ai and go to Customize, then Connectors.' },
  { text: 'Choose Add custom connector, name it Belay and paste this address:', value: address },
  {
    text: 'Open Advanced settings and paste this client ID. Leave the secret empty:',
    value: clientId,
  },
  { text: 'Choose Connect, sign in with your Belay account and pick what Claude can do.' },
];

function HowToConnect({ setup }: { setup: ClaudeSetup }) {
  const palette = useTheme();
  const steps = stepsFor(setup);
  const message = steps
    .map(({ text, value }, index) => `${index + 1}. ${text}${value ? `\n${value}` : ''}`)
    .join('\n\n');

  return (
    <View style={styles.section}>
      <AppText>Connect it once on a computer, then use it in Claude on your phone too.</AppText>
      {steps.map(({ text, value }, index) => (
        <View key={text} style={styles.step}>
          <AppText weight="bold" style={{ color: palette.accent }}>
            {index + 1}
          </AppText>
          <View style={styles.grow}>
            <AppText>{text}</AppText>
            {value ? (
              <View style={[styles.value, { backgroundColor: palette.soft }]}>
                <AppText selectable size={14}>
                  {value}
                </AppText>
              </View>
            ) : null}
          </View>
        </View>
      ))}
      {/* A computer's browser may have nothing to share with; the text can be copied there. */}
      {Platform.OS === 'web' ? null : (
        <PressButton
          label="Send these to my computer"
          variant="ghost"
          onPress={() => void Share.share({ message })}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 14 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  step: { flexDirection: 'row', gap: 12 },
  grow: { flex: 1, gap: 8 },
  value: { borderRadius: 12, padding: 12 },
});
