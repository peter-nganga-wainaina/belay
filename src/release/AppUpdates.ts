/** A newer Android build than the one installed, ready to download. */
export type ApkUpdate = { version: string; downloadUrl: string };

/** Asks where releases are published whether a newer APK is out. */
export interface AppUpdates {
  check(): Promise<ApkUpdate | null>;
}

/** For the web, iPhones and development builds, which never update from an APK. */
export class NoAppUpdates implements AppUpdates {
  async check(): Promise<ApkUpdate | null> {
    return null;
  }
}
