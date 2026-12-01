import type { ExpoConfig } from 'expo/config';

import appConfig from '../app.config';
import appJson from '../app.json';

const base = appJson.expo as ExpoConfig;
const resolve = () =>
  appConfig({ config: base, projectRoot: '.', staticConfigPath: null, packageJsonPath: null });

const original = process.env.GOOGLE_SERVICES_JSON;
afterEach(() => {
  if (original === undefined) delete process.env.GOOGLE_SERVICES_JSON;
  else process.env.GOOGLE_SERVICES_JSON = original;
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
