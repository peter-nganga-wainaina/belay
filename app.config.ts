import type { ConfigContext, ExpoConfig } from 'expo/config';

// Everything else lives in app.json. Android pushes need Firebase's google-services.json in the
// build, but the file stays out of the public repo: EAS builds get it as the file variable
// GOOGLE_SERVICES_JSON, which holds the path to a copy of it.
export default ({ config }: ConfigContext): ExpoConfig => ({
  ...(config as ExpoConfig),
  android: { ...config.android, googleServicesFile: process.env.GOOGLE_SERVICES_JSON },
});
