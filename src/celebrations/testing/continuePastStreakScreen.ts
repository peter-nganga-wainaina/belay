import { fireEvent, screen } from 'expo-router/testing-library';

/** Ticking the day's last habit opens the full-screen streak screen; Continue comes back. */
export async function continuePastStreakScreen() {
  await fireEvent.press(await screen.findByRole('button', { name: 'Continue' }));
}
