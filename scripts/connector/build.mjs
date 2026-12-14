// Bundles the Claude connector into one file for Supabase Edge Functions. The function shares the
// app's own code, whose imports have no file extensions, which the Edge runtime can't follow; a
// bundle also pins every library to package-lock.json.
//
//   node scripts/connector/build.mjs
import { build } from 'esbuild';

await build({
  entryPoints: ['src/connector/server.ts'],
  outfile: 'supabase/functions/mcp/index.js',
  bundle: true,
  format: 'esm',
  platform: 'node',
  target: 'es2022',
  // Readable stack traces in the function's logs.
  keepNames: true,
  logLevel: 'info',
});
