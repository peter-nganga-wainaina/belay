// Run by .github/workflows/ci.yml before an over-the-air update is published: stops it when
// Android phones with the released app would ignore it because of our setup, and says so when
// they need a new release instead. Needs gh, unzip and the release tags.
//   node scripts/release/check-update-reach.mjs
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { updateReach } from '../../src/release/updateReach.ts';

const run = (command, args, options) =>
  execFileSync(command, args, {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'inherit'],
    maxBuffer: 64 * 1024 * 1024,
    ...options,
  }).trim();

const androidFingerprint = (project) =>
  JSON.parse(
    run('npx', ['expo-updates', 'fingerprint:generate', '--platform', 'android'], { cwd: project }),
  ).hash;

const temporary = mkdtempSync(join(tmpdir(), 'update-reach-'));

function fingerprintInApk(tag) {
  run('gh', ['release', 'download', tag, '--pattern', 'belay.apk', '--dir', temporary]);
  return run('unzip', ['-p', join(temporary, 'belay.apk'), 'assets/fingerprint']);
}

function fingerprintOfCodeAt(tag) {
  const archive = join(temporary, 'released.tar');
  const project = join(temporary, 'released');
  run('git', ['fetch', '--depth=1', 'origin', 'tag', tag]);
  run('git', ['archive', '--prefix=released/', `--output=${archive}`, tag]);
  run('tar', ['-xf', archive, '-C', temporary]);
  run('npm', ['ci'], { cwd: project });
  return androidFingerprint(project);
}

try {
  const tag = run('gh', ['release', 'view', '--json', 'tagName', '--jq', '.tagName']);
  const reach = updateReach({
    update: androidFingerprint(process.cwd()),
    releasedApp: fingerprintInApk(tag),
    recomputeReleased: () => fingerprintOfCodeAt(tag),
  });
  console.log(
    reach === 'reaches-installed-apps'
      ? `::notice::Android phones on ${tag} will get this update.`
      : `::warning::Native code changed since ${tag}, so Android phones need a new release to get this.`,
  );
} catch (error) {
  console.log(`::error::${error.message}`);
  process.exitCode = 1;
} finally {
  rmSync(temporary, { recursive: true, force: true });
}
