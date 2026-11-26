import { useState } from 'react';

import { useAuth } from '@/auth/AuthProvider';
import { authErrorMessage } from '@/auth/authErrorMessage';
import { FormError } from '@/components/FormScreen';
import { PressButton } from '@/components/PressButton';
import { Screen } from '@/components/Screen';

export default function SettingsScreen() {
  const { auth } = useAuth();
  const [error, setError] = useState<string | null>(null);

  async function signOut() {
    setError(null);
    try {
      await auth.signOut();
    } catch (caught) {
      setError(authErrorMessage(caught));
    }
  }

  return (
    <Screen title="Settings" subtitle="Profile, time zone, rest days and your partner invite.">
      <FormError message={error} />
      <PressButton label="Sign out" variant="ghost" onPress={signOut} />
    </Screen>
  );
}
