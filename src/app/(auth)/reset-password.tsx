import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { useAuth } from '@/auth/AuthProvider';
import { authErrorMessage } from '@/auth/authErrorMessage';
import { MINIMUM_PASSWORD_LENGTH, passwordProblem } from '@/auth/signUpForm';
import { AppText } from '@/components/AppText';
import { FormError, FormScreen } from '@/components/FormScreen';
import { PressButton } from '@/components/PressButton';
import { TextField } from '@/components/TextField';

export default function ResetPasswordScreen() {
  const { auth } = useAuth();
  const { email = '' } = useLocalSearchParams<{ email?: string }>();
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [problem, setProblem] = useState<string | undefined>();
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

  function save() {
    // Checked here first: Auth uses up the code even when it refuses the password.
    const found = passwordProblem(password);
    setProblem(found);
    if (found) return;
    // On success the session change moves the user into the app.
    return run(async () => void (await auth.resetPassword(email, code.trim(), password)));
  }

  const resend = () =>
    run(async () => {
      await auth.requestPasswordReset(email);
      setNotice('A new code is on its way.');
    });

  return (
    <FormScreen
      title="Choose a new password"
      subtitle={`If ${email} has an account, we've sent it a 6-digit code.`}
    >
      <TextField
        label="Code"
        value={code}
        onChangeText={setCode}
        keyboardType="number-pad"
        autoComplete="one-time-code"
        textContentType="oneTimeCode"
        maxLength={6}
      />
      <TextField
        label="New password"
        value={password}
        onChangeText={setPassword}
        problem={problem}
        placeholder={`At least ${MINIMUM_PASSWORD_LENGTH} characters`}
        secureTextEntry
        autoComplete="new-password"
        textContentType="newPassword"
      />
      <FormError message={error} />
      {notice ? (
        <AppText accessibilityLiveRegion="polite" muted size={14}>
          {notice}
        </AppText>
      ) : null}
      <PressButton
        label="Save new password"
        onPress={save}
        disabled={isBusy || code.trim().length < 6}
      />
      <PressButton label="Send a new code" variant="ghost" onPress={resend} disabled={isBusy} />
    </FormScreen>
  );
}
