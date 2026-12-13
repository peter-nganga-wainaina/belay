import { widgetTree } from '../preview/buildTree';
import { WIDGET_SAMPLES } from '../preview/samples';
import { type WidgetTreeNode } from '../preview/widgetTreeHtml';
import {
  compactRowsThatFit,
  describe as describeWidget,
  hasSummary,
  rowsThatFit,
  TodayWidget,
} from '../TodayWidget';
import { type WidgetContent } from '../widgetContent';

function texts(node: WidgetTreeNode): string[] {
  const own = node.type === 'TextWidget' ? [String(node.props.text)] : [];
  return [...own, ...(node.children ?? []).flatMap(texts)];
}

const draw = (
  content: WidgetContent,
  height = 250,
  scheme: 'light' | 'dark' = 'light',
  width = 320,
) => widgetTree(<TodayWidget content={content} scheme={scheme} width={width} height={height} />);

const sample = (name: string) => WIDGET_SAMPLES.find((each) => each.name === name)!.content;

test.each(WIDGET_SAMPLES)(
  'the $name widget builds a tree Android can draw',
  ({ content, width, height }) => {
    expect(() => draw(content, height, 'light', width)).not.toThrow();
    expect(() => draw(content, height, 'dark', width)).not.toThrow();
  },
);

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

describe('sizes', () => {
  test('a narrow (2 × 2) widget shows the count large and the next item, without the logo', () => {
    const tree = draw(sample('busy-day'), 160, 'light', 160);
    const shown = texts(tree);

    expect(shown).toEqual(['Today', '12', '6 left', 'Read 20 pages', '+ 5 more']);
    expect(JSON.stringify(tree)).not.toContain('M3 20l6-10');
  });

  test('a narrow widget that is taller shows more of the next items', () => {
    expect(texts(draw(sample('busy-day'), 260, 'light', 160))).toEqual(
      expect.arrayContaining(['Read 20 pages', 'Pay the electricity bill', 'Stretch']),
    );
  });

  test('a narrow widget with nothing left says all clear', () => {
    expect(texts(draw(sample('all-clear'), 160, 'light', 160))).toEqual([
      'Today',
      '13',
      'All clear',
      '5 done today',
    ]);
  });

  test('a short (4 × 2 on small rows) widget moves the count into the header', () => {
    const shown = texts(draw(sample('busy-day'), 110));

    expect(shown[0]).toBe('Today · 6 left');
    expect(shown).not.toContain('6 left · 3 done');
    expect(shown).toContain('Read 20 pages');
  });

  test('the 4 × 2 size it is added at shows two rows with the summary', () => {
    const shown = texts(draw(sample('busy-day'), 170));

    expect(shown).toEqual(expect.arrayContaining(['6 left · 3 done', 'Read 20 pages']));
    expect(shown).toContain('+ 4 more');
  });

  test('room for the summary line, and rows under the large count', () => {
    expect(hasSummary(116)).toBe(true);
    expect(hasSummary(115)).toBe(false);
    // 160 dp: 160 - 28 padding - 30 header - 40 count = 62: 2 rows of 28, or 1 and "more".
    expect(compactRowsThatFit(160, 2)).toBe(2);
    expect(compactRowsThatFit(160, 6)).toBe(1);
    expect(compactRowsThatFit(110, 6)).toBe(1);
  });
});
