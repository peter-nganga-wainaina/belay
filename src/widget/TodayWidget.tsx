'use no memo';
// The widget is drawn by Android from a description of this tree, not rendered by React, so it
// uses only the widget library's elements and no hooks. 'use no memo' keeps the React Compiler,
// if it is ever turned on, from rewriting it.

import { FlexWidget, SvgWidget, TextWidget } from 'react-native-android-widget';

import { paletteFor, type ColorScheme } from '@/theme/palette';

import { type WidgetContent, type WidgetItem } from './widgetContent';

export const WIDGET_NAME = 'Today';

type Hex = `#${string}`;

type Colors = {
  ground: Hex;
  ink: Hex;
  muted: Hex;
  line: Hex;
  off: Hex;
  accent: Hex;
  maroon: Hex;
  urgent: Hex;
  pill: Hex;
  pillText: Hex;
};

function colorsFor(scheme: ColorScheme): Colors {
  const palette = paletteFor(scheme);
  return {
    ground: palette.ground as Hex,
    ink: palette.ink as Hex,
    muted: palette.muted as Hex,
    line: palette.line as Hex,
    off: palette.off as Hex,
    accent: palette.accent as Hex,
    maroon: palette.maroon as Hex,
    urgent: scheme === 'dark' ? '#ff8fa6' : '#a1273f',
    pill: scheme === 'dark' ? '#3a2416' : '#fff1e4',
    pillText: scheme === 'dark' ? '#ffb46b' : '#a14b05',
  };
}

// Lexend is bundled with the widget by the config plugin in app.json; a family is its file name.
const font = {
  regular: 'Lexend_400Regular',
  medium: 'Lexend_500Medium',
  semibold: 'Lexend_600SemiBold',
  bold: 'Lexend_700Bold',
} as const;

const MOUNTAIN =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 20l6-10 4 6 3-4 5 8z"/></svg>';

const flame = (color: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="${color}" d="M12.3 2.2c.4 3 2.4 4.6 4 6.6 1.5 1.8 2.7 3.8 2.7 6.4A7 7 0 0 1 5 15.2c0-2.6 1.3-4.6 2.9-6 .1 1.7.9 3 2.2 3.6-.5-3.6.4-7.6 2.2-10.6z"/></svg>`;

const check = (color: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>`;

// Heights in dp, for working out how many rows fit.
const PADDING = 14;
const HEADER_HEIGHT = 30;
const SUMMARY_HEIGHT = 24;
const ROW_HEIGHT = 34;
const FOOTER_HEIGHT = 20;

/** How many items fit in a widget `height` dp tall, leaving room for the "+ N more" line. */
export function rowsThatFit(height: number, itemCount: number): number {
  const room = height - PADDING * 2 - HEADER_HEIGHT - SUMMARY_HEIGHT;
  const allRows = Math.max(1, Math.floor(room / ROW_HEIGHT));
  if (itemCount <= allRows) return itemCount;
  return Math.max(1, Math.floor((room - FOOTER_HEIGHT) / ROW_HEIGHT));
}

type Props = { content: WidgetContent; scheme: ColorScheme; height: number };

/** The Today widget: what's left today, tapping anywhere opens Belay. */
export function TodayWidget({ content, scheme, height }: Props) {
  const colors = colorsFor(scheme);
  return (
    <FlexWidget
      clickAction="OPEN_APP"
      accessibilityLabel={describe(content)}
      style={{
        height: 'match_parent',
        width: 'match_parent',
        flexDirection: 'column',
        backgroundColor: colors.ground,
        borderRadius: 24,
        padding: PADDING,
      }}
    >
      <Header content={content} colors={colors} />
      {content.status === 'ready' ? (
        <Day content={content} colors={colors} height={height} />
      ) : (
        <Message
          colors={colors}
          text={
            content.status === 'signedOut'
              ? 'Open Belay to sign in.'
              : 'Open Belay to load your day.'
          }
        />
      )}
    </FlexWidget>
  );
}

/** What a screen reader says for the whole widget. */
export function describe(content: WidgetContent): string {
  if (content.status === 'signedOut') return 'Belay. Open Belay to sign in.';
  if (content.status === 'unavailable') return 'Belay. Open Belay to load your day.';
  const left = content.items.length;
  if (left === 0) return 'Belay today: all clear. Opens Belay.';
  return `Belay today: ${left} left, ${content.doneCount} done. Next: ${content.items[0]!.title}. Opens Belay.`;
}

function Header({ content, colors }: { content: WidgetContent; colors: Colors }) {
  const streak = content.status === 'ready' ? content.streak : null;
  return (
    <FlexWidget
      style={{
        width: 'match_parent',
        height: HEADER_HEIGHT,
        flexDirection: 'row',
        alignItems: 'center',
      }}
    >
      <FlexWidget
        style={{
          width: 26,
          height: 26,
          borderRadius: 8,
          backgroundColor: colors.maroon,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <SvgWidget svg={MOUNTAIN} style={{ width: 16, height: 16 }} />
      </FlexWidget>
      <FlexWidget style={{ flex: 1, marginLeft: 8 }}>
        <TextWidget
          text="Today"
          style={{ fontSize: 17, fontFamily: font.bold, color: colors.ink }}
        />
      </FlexWidget>
      {streak !== null && streak > 0 ? (
        <FlexWidget
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: colors.pill,
            borderRadius: 12,
            paddingVertical: 3,
            paddingLeft: 6,
            paddingRight: 9,
          }}
        >
          <SvgWidget svg={flame('#ff8a1f')} style={{ width: 14, height: 14 }} />
          <TextWidget
            text={String(streak)}
            style={{
              marginLeft: 3,
              fontSize: 13,
              fontFamily: font.semibold,
              color: colors.pillText,
            }}
          />
        </FlexWidget>
      ) : null}
    </FlexWidget>
  );
}

type DayProps = {
  content: Extract<WidgetContent, { status: 'ready' }>;
  colors: Colors;
  height: number;
};

function Day({ content, colors, height }: DayProps) {
  const { items, doneCount } = content;
  if (items.length === 0) {
    return (
      <FlexWidget
        style={{ width: 'match_parent', flex: 1, flexDirection: 'row', alignItems: 'center' }}
      >
        <SvgWidget svg={check(colors.accent)} style={{ width: 20, height: 20 }} />
        <TextWidget
          text={doneCount > 0 ? `All clear: ${doneCount} done today` : 'All clear for today'}
          style={{ marginLeft: 8, fontSize: 15, fontFamily: font.medium, color: colors.ink }}
        />
      </FlexWidget>
    );
  }
  const shown = rowsThatFit(height, items.length);
  const hidden = items.length - shown;
  return (
    <FlexWidget style={{ width: 'match_parent', flex: 1, flexDirection: 'column' }}>
      <TextWidget
        text={doneCount > 0 ? `${items.length} left · ${doneCount} done` : `${items.length} left`}
        style={{
          height: SUMMARY_HEIGHT,
          fontSize: 12,
          fontFamily: font.regular,
          color: colors.muted,
        }}
      />
      {items.slice(0, shown).map((item, index) => (
        <Row key={item.key} item={item} colors={colors} isLast={index === shown - 1} />
      ))}
      {hidden > 0 ? (
        <TextWidget
          text={`+ ${hidden} more`}
          style={{
            height: FOOTER_HEIGHT,
            marginTop: 2,
            fontSize: 12,
            fontFamily: font.regular,
            color: colors.muted,
          }}
        />
      ) : null}
    </FlexWidget>
  );
}

function Row({ item, colors, isLast }: { item: WidgetItem; colors: Colors; isLast: boolean }) {
  return (
    <FlexWidget
      style={{
        width: 'match_parent',
        height: ROW_HEIGHT,
        flexDirection: 'row',
        alignItems: 'center',
        ...(isLast ? {} : { borderBottomWidth: 1, borderBottomColor: colors.line }),
      }}
    >
      <FlexWidget
        style={{ width: 16, height: 16, borderRadius: 8, borderWidth: 2, borderColor: colors.off }}
      />
      <FlexWidget style={{ flex: 1, marginLeft: 10 }}>
        <TextWidget
          text={item.title}
          maxLines={1}
          truncate="END"
          style={{ fontSize: 14, fontFamily: font.medium, color: colors.ink }}
        />
      </FlexWidget>
      {item.note ? (
        <TextWidget
          text={item.note}
          maxLines={1}
          style={{
            marginLeft: 8,
            fontSize: 12,
            fontFamily: font.regular,
            color: item.isUrgent ? colors.urgent : colors.muted,
          }}
        />
      ) : null}
    </FlexWidget>
  );
}

function Message({ colors, text }: { colors: Colors; text: string }) {
  return (
    <FlexWidget style={{ width: 'match_parent', flex: 1, justifyContent: 'center' }}>
      <TextWidget
        text={text}
        style={{ fontSize: 14, fontFamily: font.medium, color: colors.muted }}
      />
    </FlexWidget>
  );
}
