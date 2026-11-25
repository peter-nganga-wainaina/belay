// Smoke test: renders the real route tree in src/app, proving the app boots and the
// test setup can drive it. Later slices replace this with tests of real behaviour.
import { renderRouter, screen } from 'expo-router/testing-library';

test('the app opens on a screen showing its name', async () => {
  await renderRouter('./src/app');

  expect(screen).toHavePathname('/');
  expect(screen.getByText('Belay')).toBeOnTheScreen();
});
