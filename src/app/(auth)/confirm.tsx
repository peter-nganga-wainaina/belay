import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { useAuth } from '@/auth/AuthProvider';
import { authErrorMessage } from '@/auth/authErrorMessage';
import { AppText } from '@/components/AppText';
import { FormError, FormScreen } from '@/components/FormScreen';
import { PressButton } from '@/components/PressButton';
import { TextField } from '@/components/TextField';

export default function ConfirmScreen() {
  const { auth } = useAuth();
  const { email = '' } = useLocalSearchParams<{ email?: string }>();
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  async function run(action: () => Promise<void>) {
    setIsBusy(true);
    setError(null);
    setNotice(null);
    try {
      await action();
    } catch (caught) {
      setError(authErrorMessage(caught));
    } finally {
      setIsBusy(false);
    }
  }

  // On success the session change moves the user into the app.
  const confirm = () => run(async () => void (await auth.confirmSignUp(email, code.trim())));
  const resend = () =>
    run(async () => {
      await auth.resendConfirmation(email);
      setNotice('A new code is on its way.');
    });

  return (
    <FormScreen title="Check your email" subtitle={`We sent a 6-digit code to ${email}.`}>
      <TextField
        label="Code"
        value={code}
        onChangeText={setCode}
        keyboardType="number-pad"
        autoComplete="one-time-code"
        textContentType="oneTimeCode"
        maxLength={6}
      />
      <FormError message={error} />
      {notice ? (
        <AppText accessibilityLiveRegion="polite" muted size={14}>
          {notice}
        </AppText>
      ) : null}
      <PressButton label="Confirm" onPress={confirm} disabled={isBusy || code.trim().length < 6} />
      <PressButton label="Send a new code" variant="ghost" onPress={resend} disabled={isBusy} />
    </FormScreen>
  );
}
