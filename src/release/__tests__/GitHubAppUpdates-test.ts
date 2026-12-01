import { GitHubAppUpdates } from '../GitHubAppUpdates';

const LATEST = 'https://api.github.com/repos/owner/app/releases/latest';
const APK_URL = 'https://github.com/owner/app/releases/download/v1.2.0/belay.apk';

/** Answers like GitHub's "latest release" endpoint. */
function fakeGitHub(status: number, body: unknown = {}) {
  const requests: string[] = [];
  const fetch = async (url: string) => {
    requests.push(url);
    return new Response(JSON.stringify(body), { status });
  };
  return { fetch, requests };
}

const release = (tag: string, assets = [{ name: 'belay.apk', browser_download_url: APK_URL }]) => ({
  tag_name: tag,
  assets,
});

const updatesFrom = (github: ReturnType<typeof fakeGitHub>, installedVersion = '1.1.0') =>
  new GitHubAppUpdates({ latestReleaseUrl: LATEST, installedVersion, fetch: github.fetch });

test('a newer release is offered with its APK', async () => {
  const github = fakeGitHub(200, release('v1.2.0'));

  await expect(updatesFrom(github).check()).resolves.toEqual({
    version: '1.2.0',
    downloadUrl: APK_URL,
  });
  expect(github.requests).toEqual([LATEST]);
});

test('the release already installed is not offered', async () => {
  await expect(updatesFrom(fakeGitHub(200, release('v1.1.0'))).check()).resolves.toBeNull();
});

test('an older release is not offered', async () => {
  await expect(updatesFrom(fakeGitHub(200, release('v1.0.0'))).check()).resolves.toBeNull();
});

test('no releases yet (or a private repository) means no update', async () => {
  await expect(updatesFrom(fakeGitHub(404)).check()).resolves.toBeNull();
});

test('any other failure from GitHub is reported', async () => {
  await expect(updatesFrom(fakeGitHub(500)).check()).rejects.toThrow(/500/);
});

test('a newer release without the APK is reported, not offered', async () => {
  const github = fakeGitHub(
    200,
    release('v1.2.0', [{ name: 'notes.txt', browser_download_url: 'x' }]),
  );

  await expect(updatesFrom(github).check()).rejects.toThrow(/belay\.apk/);
});
