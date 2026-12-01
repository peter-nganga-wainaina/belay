import type { ConfigContext, ExpoConfig } from 'expo/config';

// Everything else lives in app.json. Android pushes need Firebase's google-services.json in the
// build, but the file stays out of the public repo: the release workflow writes it from a GitHub
// secret and sets GOOGLE_SERVICES_JSON to its path.
export default ({ config }: ConfigContext): ExpoConfig => ({
  ...(config as ExpoConfig),
  android: { ...config.android, googleServicesFile: process.env.GOOGLE_SERVICES_JSON },
});
