// Builds the page where a user approves Claude, as plain files in scripts/connector/dist/, for any static
// host. It must be served at <site URL>/oauth/consent, the path in supabase/config.jsonc.
//
//   node scripts/connector/build-page.mjs   needs EXPO_PUBLIC_SUPABASE_URL and ..._PUBLISHABLE_KEY
import { copyFile, mkdir, readFile, rm, writeFile } from 'node:fs/promises';

import { build } from 'esbuild';

const url = required('EXPO_PUBLIC_SUPABASE_URL');
const key = required('EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY');
const source = 'src/claude/approval/page';
const out = 'scripts/connector/dist/oauth';

await rm('scripts/connector/dist', { recursive: true, force: true });
await mkdir(out, { recursive: true });
await build({
  entryPoints: [`${source}/consent.ts`],
  outfile: `${out}/consent.js`,
  bundle: true,
  minify: true,
  format: 'esm',
  target: 'es2022',
  define: { SUPABASE_URL: JSON.stringify(url), SUPABASE_PUBLISHABLE_KEY: JSON.stringify(key) },
});
const html = await readFile(`${source}/consent.html`, 'utf8');
await writeFile(`${out}/consent.html`, html.replace('%SUPABASE_URL%', new URL(url).origin));
await copyFile(`${source}/consent.css`, `${out}/consent.css`);
await copyFile('assets/icon.png', `${out}/icon.png`);
const fonts = 'node_modules/@expo-google-fonts/lexend';
await copyFile(`${fonts}/400Regular/Lexend_400Regular.ttf`, `${out}/lexend-400.ttf`);
await copyFile(`${fonts}/700Bold/Lexend_700Bold.ttf`, `${out}/lexend-700.ttf`);
console.log(`Built the approval page for ${new URL(url).host} in scripts/connector/dist/`);

function required(name) {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set`);
  return value;
}
