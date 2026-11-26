import { router } from 'expo-router';
import { useState } from 'react';

import { useAuth } from '@/auth/AuthProvider';
import { authErrorMessage } from '@/auth/authErrorMessage';
import { emailProblem } from '@/auth/signUpForm';
import { FormError, FormScreen } from '@/components/FormScreen';
import { PressButton } from '@/components/PressButton';
import { TextField } from '@/components/TextField';

export default function ForgotPasswordScreen() {
  const { auth } = useAuth();
  const [email, setEmail] = useState('');
  const [problem, setProblem] = useState<string | undefined>();
  const [error, setError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  async function sendCode() {
    const found = emailProblem(email);
    setProblem(found);
    setError(null);
    if (found) return;
    setIsBusy(true);
    try {
      const trimmedEmail = email.trim();
      await auth.requestPasswordReset(trimmedEmail);
      router.push({ pathname: '/reset-password', params: { email: trimmedEmail } });
    } catch (caught) {
      setError(authErrorMessage(caught));
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <FormScreen
      title="Forgot your password?"
      subtitle="We'll email you a 6-digit code to choose a new one."
    >
      <TextField
        label="Email"
        value={email}
        onChangeText={setEmail}
        problem={problem}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        textContentType="emailAddress"
      />
      <FormError message={error} />
      <PressButton label="Send code" onPress={sendCode} disabled={isBusy} />
      <PressButton label="Back to sign in" variant="ghost" onPress={() => router.back()} />
    </FormScreen>
  );
}
