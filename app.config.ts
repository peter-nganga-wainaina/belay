import type { ConfigContext, ExpoConfig } from 'expo/config';
import { type ConfigPlugin, withEntitlementsPlist } from 'expo/config-plugins';

// A free Apple ID can't sign an app that asks for push notifications, so an iPhone build signed
// with one (scripts/ios/install-iphone.sh sets APPLE_FREE_TEAM) leaves the permission out.
// Reminders scheduled on the phone itself still work; pushes from the partner don't arrive.
const withoutPushNotifications: ConfigPlugin = (config) =>
  withEntitlementsPlist(config, (entitlements) => {
    delete entitlements.modResults['aps-environment'];
    return entitlements;
  });

// Everything else lives in app.json. Android pushes need Firebase's google-services.json in the
// build, but the file stays out of the public repo: the release workflow writes it from a GitHub
// secret and sets GOOGLE_SERVICES_JSON to its path.
export default ({ config }: ConfigContext): ExpoConfig => {
  const resolved: ExpoConfig = {
    ...(config as ExpoConfig),
    android: { ...config.android, googleServicesFile: process.env.GOOGLE_SERVICES_JSON },
  };
  return process.env.APPLE_FREE_TEAM ? withoutPushNotifications(resolved) : resolved;
};
