import type { ExpoConfig } from 'expo/config';

import appConfig from '../app.config';
import appJson from '../app.json';

const base = appJson.expo as ExpoConfig;
const resolve = () =>
  appConfig({ config: base, projectRoot: '.', staticConfigPath: null, packageJsonPath: null });

// Runs the iOS entitlements step of the config's plugins on the entitlements a push-enabled
// build starts with (expo-notifications adds aps-environment), as prebuild would.
async function iosEntitlements(config: ExpoConfig) {
  const mod = (config as { mods?: { ios?: { entitlements?: Function } } }).mods?.ios?.entitlements;
  const start = { 'aps-environment': 'development' };
  if (!mod) return start;
  const result = await mod({
    ...config,
    modResults: { ...start },
    modRequest: { platform: 'ios', modName: 'entitlements', projectRoot: '.' },
  });
  return result.modResults;
}

const originals = {
  GOOGLE_SERVICES_JSON: process.env.GOOGLE_SERVICES_JSON,
  APPLE_FREE_TEAM: process.env.APPLE_FREE_TEAM,
};
afterEach(() => {
  for (const [name, value] of Object.entries(originals)) {
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
  }
});

test('a build with the Firebase file variable puts that file in the Android app', () => {
  process.env.GOOGLE_SERVICES_JSON = '/tmp/eas/google-services.json';

  expect(resolve().android?.googleServicesFile).toBe('/tmp/eas/google-services.json');
});

test('without the variable there is no Firebase file, and the rest of app.json is kept', () => {
  delete process.env.GOOGLE_SERVICES_JSON;

  const config = resolve();

  expect(config.android?.googleServicesFile).toBeUndefined();
  expect(config.android?.package).toBe(base.android?.package);
  expect(config.updates).toEqual(base.updates);
});

test('a free Apple team build leaves out the push permission it cannot sign', async () => {
  process.env.APPLE_FREE_TEAM = '1';

  expect(await iosEntitlements(resolve())).not.toHaveProperty('aps-environment');
});

test('a normal iPhone build keeps the push permission and every plugin from app.json', async () => {
  delete process.env.APPLE_FREE_TEAM;

  const config = resolve();

  expect(await iosEntitlements(config)).toHaveProperty('aps-environment', 'development');
  expect(config.plugins).toEqual(base.plugins);
});

test('Android may fire reminders on the minute, so they ask for exact alarms', () => {
  // USE_EXACT_ALARM is granted on install from Android 13; SCHEDULE_EXACT_ALARM covers 12.
  // Without either, Android 12+ fires reminders only roughly, often well after their time.
  expect(resolve().android?.permissions).toEqual(
    expect.arrayContaining([
      'android.permission.USE_EXACT_ALARM',
      'android.permission.SCHEDULE_EXACT_ALARM',
    ]),
  );
});

test('the home-screen widget can be made as small as 2 × 2, and is added at 4 × 2', () => {
  const plugin = resolve().plugins?.find(
    (each) => Array.isArray(each) && each[0] === 'react-native-android-widget',
  ) as [string, { widgets: Record<string, unknown>[] }];
  const [today] = plugin[1].widgets;

  // Android's minimum for n cells is 70n − 30 dp, so 110 dp is 2 cells either way.
  expect(today).toMatchObject({
    minWidth: '110dp',
    minHeight: '110dp',
    targetCellWidth: 4,
    targetCellHeight: 2,
    resizeMode: 'horizontal|vertical',
  });
});
