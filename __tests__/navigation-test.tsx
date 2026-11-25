// Integration test: renders the real route tree in src/app and drives it the way a user
// would, through the tab bar.
import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';

const APP_DIR = './src/app';

describe('app navigation', () => {
  test('opens on the Today tab', async () => {
    await renderRouter(APP_DIR);

    expect(screen).toHavePathname('/');
    expect(screen.getByRole('header', { name: 'Today' })).toBeOnTheScreen();
  });

  test.each([
    ['Goals', '/goals'],
    ['Together', '/together'],
    ['Settings', '/settings'],
  ])('the %s tab opens its screen', async (tabName, pathname) => {
    await renderRouter(APP_DIR);

    await fireEvent.press(screen.getByRole('tab', { name: tabName }));

    expect(screen).toHavePathname(pathname);
    expect(screen.getByRole('header', { name: tabName })).toBeOnTheScreen();
  });

  test('the add button opens the add sheet', async () => {
    await renderRouter(APP_DIR);

    await fireEvent.press(screen.getByRole('button', { name: 'Add something' }));

    expect(screen).toHavePathname('/add');
  });
});
