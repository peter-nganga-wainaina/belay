// Serves the approval page on this computer at http://127.0.0.1:3000/belay, as GitHub Pages
// would: under the repo's name, with .html left off.
//
//   node --env-file=.env scripts/connector/serve-page.mjs
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname } from 'node:path';

await import('./build-page.mjs');

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.png': 'image/png',
  '.ttf': 'font/ttf',
};

createServer(async (request, response) => {
  const { pathname } = new URL(request.url, 'http://127.0.0.1');
  const name = /^\/belay\/oauth\/([a-z0-9-]+(?:\.[a-z]+)?)$/.exec(pathname)?.[1];
  const file = name && (extname(name) ? name : `${name}.html`);
  try {
    if (!file) throw new Error('not a page');
    const body = await readFile(`scripts/connector/dist/oauth/${file}`);
    response.writeHead(200, { 'content-type': TYPES[extname(file)] }).end(body);
  } catch {
    response.writeHead(404).end('Not found');
  }
}).listen(3000, '127.0.0.1', () => {
  console.log(
    'Approval page running. Leave it open: Claude opens the page when you connect Belay.',
  );
});
