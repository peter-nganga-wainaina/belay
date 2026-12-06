import { widgetTree } from '../preview/buildTree';
import { WIDGET_SAMPLES } from '../preview/samples';
import { type WidgetTreeNode } from '../preview/widgetTreeHtml';
import { describe as describeWidget, rowsThatFit, TodayWidget } from '../TodayWidget';
import { type WidgetContent } from '../widgetContent';

function texts(node: WidgetTreeNode): string[] {
  const own = node.type === 'TextWidget' ? [String(node.props.text)] : [];
  return [...own, ...(node.children ?? []).flatMap(texts)];
}

const draw = (content: WidgetContent, height = 250, scheme: 'light' | 'dark' = 'light') =>
  widgetTree(<TodayWidget content={content} scheme={scheme} height={height} />);

const sample = (name: string) => WIDGET_SAMPLES.find((each) => each.name === name)!.content;

test.each(WIDGET_SAMPLES)('the $name widget builds a tree Android can draw', ({ content }) => {
  expect(() => draw(content, 250, 'light')).not.toThrow();
  expect(() => draw(content, 250, 'dark')).not.toThrow();
});

test('a busy day shows what fits, how much is left and done, and how many more there are', () => {
  const shown = texts(draw(sample('busy-day'), 250));

  expect(shown).toEqual(
    expect.arrayContaining(['Today', '12', '6 left · 3 done', 'Read 20 pages', 'Habit · 18:00']),
  );
  expect(shown).toContain('+ 2 more');
  expect(shown).not.toContain('Go for a run');
});

test('a taller widget shows more rows, and every row when they fit', () => {
  expect(texts(draw(sample('busy-day'), 400))).toEqual(
    expect.arrayContaining(['Go for a run', 'Return library books']),
  );
  expect(texts(draw(sample('busy-day'), 400)).some((text) => text.includes('more'))).toBe(false);
});

test('an empty list says the day is clear', () => {
  expect(texts(draw(sample('all-clear')))).toContain('All clear: 5 done today');
  expect(texts(draw({ status: 'ready', doneCount: 0, streak: 0, items: [] }))).toEqual([
    'Today',
    'All clear for today',
  ]);
});

test('signed out or not yet loaded, it says to open Belay', () => {
  expect(texts(draw({ status: 'signedOut' }))).toContain('Open Belay to sign in.');
  expect(texts(draw({ status: 'unavailable' }))).toContain('Open Belay to load your day.');
});

test('a tap anywhere opens the app, and the whole widget has a spoken description', () => {
  const root = draw(sample('busy-day'));
  expect(root.props.clickAction).toBe('OPEN_APP');
  expect(root.props.accessibilityLabel).toBe(
    'Belay today: 6 left, 3 done. Next: Read 20 pages. Opens Belay.',
  );
  expect(describeWidget(sample('all-clear'))).toBe('Belay today: all clear. Opens Belay.');
});

test('dark mode uses the dark ground', () => {
  expect(draw(sample('busy-day'), 250, 'light').props.backgroundColor).toBe('#ffffff');
  expect(draw(sample('busy-day'), 250, 'dark').props.backgroundColor).toBe('#17100e');
});

test('rows that fit leave room for the "more" line only when some are hidden', () => {
  // 250 dp: 250 - 28 padding - 30 header - 24 summary = 168, room for 4 rows of 34, and still
  // 4 with the 20 dp "more" line. At 230 dp, 148 holds 4 rows, but only 3 with the line.
  expect(rowsThatFit(250, 4)).toBe(4);
  expect(rowsThatFit(250, 6)).toBe(4);
  expect(rowsThatFit(230, 4)).toBe(4);
  expect(rowsThatFit(230, 6)).toBe(3);
  expect(rowsThatFit(100, 6)).toBe(1);
});
