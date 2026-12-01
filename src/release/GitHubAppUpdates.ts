import { type ApkUpdate, type AppUpdates } from './AppUpdates';
import { isNewerVersion } from './releaseVersion';

/** The file the release workflow attaches to every release. */
export const APK_ASSET = 'belay.apk';

type Fetch = (url: string) => Promise<Response>;

type GitHubRelease = {
  tag_name: string;
  assets: { name: string; browser_download_url: string }[];
};

/**
 * Checks GitHub's latest release, which never includes pre-releases, against the installed
 * version. GitHub answers 404 when there's no release yet or the repository is private.
 */
export class GitHubAppUpdates implements AppUpdates {
  constructor(
    private readonly options: { latestReleaseUrl: string; installedVersion: string; fetch: Fetch },
  ) {}

  async check(): Promise<ApkUpdate | null> {
    const response = await this.options.fetch(this.options.latestReleaseUrl);
    if (response.status === 404) return null;
    if (!response.ok)
      throw new Error(`Checking for an update failed: GitHub said ${response.status}`);
    const release = (await response.json()) as GitHubRelease;
    if (!isNewerVersion(release.tag_name, this.options.installedVersion)) return null;
    const apk = release.assets.find((asset) => asset.name === APK_ASSET);
    if (!apk) throw new Error(`Release ${release.tag_name} has no ${APK_ASSET}`);
    return { version: release.tag_name.replace(/^v/, ''), downloadUrl: apk.browser_download_url };
  }
}
