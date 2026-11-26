import { router } from 'expo-router';
import { useState } from 'react';

import { useAuth } from '@/auth/AuthProvider';
import { authErrorMessage } from '@/auth/authErrorMessage';
import { MINIMUM_PASSWORD_LENGTH, type SignUpProblems, validateSignUp } from '@/auth/signUpForm';
import { deviceTimeZone } from '@/auth/timeZone';
import { FormError, FormScreen } from '@/components/FormScreen';
import { PressButton } from '@/components/PressButton';
import { TextField } from '@/components/TextField';

export default function SignUpScreen() {
  const { auth } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [problems, setProblems] = useState<SignUpProblems>({});
  const [error, setError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  async function signUp() {
    const found = validateSignUp({ name, email, password });
    setProblems(found);
    setError(null);
    if (Object.keys(found).length > 0) return;
    setIsBusy(true);
    try {
      const trimmedEmail = email.trim();
      await auth.signUp({
        name: name.trim(),
        email: trimmedEmail,
        password,
        timeZone: deviceTimeZone(),
      });
      router.push({ pathname: '/confirm', params: { email: trimmedEmail } });
    } catch (caught) {
      setError(authErrorMessage(caught));
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <FormScreen title="Create your account" subtitle="Your partner will see the name you pick.">
      <TextField
        label="Name"
        value={name}
        onChangeText={setName}
        problem={problems.name}
        autoComplete="name"
        textContentType="givenName"
      />
      <TextField
        label="Email"
        value={email}
        onChangeText={setEmail}
        problem={problems.email}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        textContentType="emailAddress"
      />
      <TextField
        label="Password"
        value={password}
        onChangeText={setPassword}
        problem={problems.password}
        placeholder={`At least ${MINIMUM_PASSWORD_LENGTH} characters`}
        secureTextEntry
        autoComplete="new-password"
        textContentType="newPassword"
      />
      <FormError message={error} />
      <PressButton label="Create account" onPress={signUp} disabled={isBusy} />
      <PressButton
        label="Already have an account? Sign in"
        variant="ghost"
        onPress={() => router.replace('/sign-in')}
      />
    </FormScreen>
  );
}
