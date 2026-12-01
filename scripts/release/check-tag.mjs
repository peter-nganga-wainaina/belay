// Run by .github/workflows/release.yml: stops the release when the tag doesn't match app.json's
// version, and prints what the tag means as GitHub Actions outputs.
//   node scripts/release/check-tag.mjs v1.1.0
import { readFileSync } from 'node:fs';

import { releaseFromTag } from '../../src/release/releaseVersion.ts';

const tag = process.argv[2] ?? '';
const { expo } = JSON.parse(readFileSync(new URL('../../app.json', import.meta.url), 'utf8'));
const release = releaseFromTag(tag, expo.version);
console.log(`version=${release.version}`);
console.log(`prerelease=${release.isPrerelease}`);
