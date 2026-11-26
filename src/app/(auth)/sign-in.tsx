import { router } from 'expo-router';
import { useState } from 'react';

import { AuthError } from '@/auth/AuthService';
import { useAuth } from '@/auth/AuthProvider';
import { authErrorMessage } from '@/auth/authErrorMessage';
import { FormError, FormScreen } from '@/components/FormScreen';
import { PressButton } from '@/components/PressButton';
import { TextField } from '@/components/TextField';

export default function SignInScreen() {
  const { auth } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  async function signIn() {
    setIsBusy(true);
    setError(null);
    try {
      // On success the session change moves the user into the app.
      await auth.signIn(email.trim(), password);
    } catch (caught) {
      if (caught instanceof AuthError && caught.kind === 'email_not_confirmed') {
        router.push({ pathname: '/confirm', params: { email: email.trim() } });
      } else {
        setError(authErrorMessage(caught));
      }
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <FormScreen title="Welcome back" subtitle="Sign in to pick up where you left off.">
      <TextField
        label="Email"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        textContentType="emailAddress"
      />
      <TextField
        label="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="current-password"
        textContentType="password"
      />
      <FormError message={error} />
      <PressButton label="Sign in" onPress={signIn} disabled={isBusy} />
      <PressButton
        label="Forgot your password?"
        variant="ghost"
        onPress={() => router.push('/forgot-password')}
      />
      <PressButton
        label="New here? Create an account"
        variant="ghost"
        onPress={() => router.push('/sign-up')}
      />
    </FormScreen>
  );
}
