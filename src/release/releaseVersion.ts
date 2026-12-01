// Versions are plain major.minor.patch. A release tag is "v" plus the app's version, with an
// optional "-suffix" (v1.1.0-rc.1) for a test build that phones shouldn't be offered.

type Version = readonly [number, number, number];

const VERSION = /^v?(\d+)\.(\d+)\.(\d+)$/;
const TAG = /^v(\d+\.\d+\.\d+)(?:-([0-9A-Za-z.-]+))?$/;

function parse(text: string): Version {
  const match = VERSION.exec(text);
  if (!match) throw new Error(`"${text}" is not a version like 1.2.3`);
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

export type Release = { version: string; isPrerelease: boolean };

/** What a release tag means, checked against the version the app was built with. */
export function releaseFromTag(tag: string, appVersion: string): Release {
  const match = TAG.exec(tag);
  if (!match) throw new Error(`Tag "${tag}" should be v and a version, like v${appVersion}`);
  const version = match[1]!;
  if (version !== appVersion) {
    throw new Error(
      `Tag "${tag}" is for ${version}, but the app's version is ${appVersion}. ` +
        'Change "version" in app.json, or tag the version it has.',
    );
  }
  return { version, isPrerelease: match[2] !== undefined };
}

/** Whether `candidate` (a version or a v-tag) is later than `installed`. */
export function isNewerVersion(candidate: string, installed: string): boolean {
  const a = parse(candidate);
  const b = parse(installed);
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return a[i]! > b[i]!;
  }
  return false;
}
