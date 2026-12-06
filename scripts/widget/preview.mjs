// Photographs the Android home-screen widget's example states (src/widget/preview/samples.ts)
// from the same widget tree the app sends to Android, and refreshes the picture Android's widget
// picker shows (assets/widget-preview.png). Android draws the real widget itself, so these are
// close but not exact: check a real phone too. Run: npm run widget:preview
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';

// Playwright isn't one of the app's dependencies: install it once (npm i -g playwright, then
// npx playwright install chromium). Loaded with require so a global install is found.
const { chromium } = createRequire(import.meta.url)('playwright');

const pagesDir = mkdtempSync(path.join(tmpdir(), 'belay-widget-'));
const outDir = process.argv[2] ?? pagesDir;

execFileSync(
  'npx',
  ['jest', '--ci', 'src/widget/preview/__tests__/widgetTreeHtml-test.tsx', '-t', 'preview pages'],
  { stdio: 'inherit', env: { ...process.env, WIDGET_PREVIEW_DIR: pagesDir } },
);

const browser = await chromium.launch();
const page = await browser.newPage({ deviceScaleFactor: 2 });
for (const file of readdirSync(pagesDir).filter((name) => name.endsWith('.html'))) {
  await page.goto(`file://${path.join(pagesDir, file)}`);
  await page.evaluate(() => document.fonts.ready);
  const widget = page.locator('#widget');
  await widget.screenshot({ path: path.join(outDir, file.replace('.html', '.png')) });
  if (file === 'busy-day-light.html') {
    await page.evaluate(() => (document.body.style.background = 'transparent'));
    await widget.screenshot({ path: 'assets/widget-preview.png', omitBackground: true });
  }
}
await browser.close();
console.log(`Pictures in ${outDir}; assets/widget-preview.png refreshed.`);
