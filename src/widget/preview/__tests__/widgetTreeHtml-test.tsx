/// <reference types="node" />
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import { TodayWidget } from '../../TodayWidget';
import { widgetTree } from '../buildTree';
import { WIDGET_SAMPLES } from '../samples';
import { cssColor, widgetPreviewPage, widgetTreeHtml } from '../widgetTreeHtml';

test('Android colours become CSS colours', () => {
  expect(cssColor('#7d1d3a')).toBe('#7d1d3a');
  expect(cssColor('#807d1d3a')).toBe('rgba(125, 29, 58, 0.502)');
});

test('a widget tree becomes HTML with its words, colours and layout', () => {
  const sample = WIDGET_SAMPLES.find((each) => each.name === 'busy-day')!;
  const html = widgetTreeHtml(
    widgetTree(
      <TodayWidget
        content={sample.content}
        scheme="light"
        width={sample.width}
        height={sample.height}
      />,
    ),
  );

  expect(html).toContain('>Read 20 pages</div>');
  expect(html).toContain('background: #ffffff');
  expect(html).toContain('flex-direction: row');
  expect(html).toContain('text-overflow: ellipsis');
  expect(html).toContain('aria-label="Belay today: 6 left, 3 done.');
});

// npm run widget:preview sets WIDGET_PREVIEW_DIR to write a page per sample and colour scheme,
// for scripts/widget/preview.mjs to photograph.
const outDir = process.env.WIDGET_PREVIEW_DIR;
const fontDir = path.resolve('node_modules/@expo-google-fonts/lexend');
const fontCss = [400, 500, 600, 700]
  .map((weight) => {
    const name = { 400: '400Regular', 500: '500Medium', 600: '600SemiBold', 700: '700Bold' }[
      weight
    ]!;
    const url = `file://${fontDir}/${name}/Lexend_${name}.ttf`;
    return `@font-face{font-family:Lexend;font-weight:${weight};src:url("${url}")}`;
  })
  .join('\n');

(outDir ? test : test.skip)('writes the preview pages', () => {
  mkdirSync(outDir!, { recursive: true });
  for (const { name, content, width, height } of WIDGET_SAMPLES) {
    for (const scheme of ['light', 'dark'] as const) {
      const tree = widgetTree(
        <TodayWidget content={content} scheme={scheme} width={width} height={height} />,
      );
      const background = scheme === 'dark' ? '#000000' : '#d9d0cc';
      const page = widgetPreviewPage(tree, { width, height, background, fontCss });
      writeFileSync(path.join(outDir!, `${name}-${scheme}.html`), page);
    }
  }
});
