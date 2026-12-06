// Draws a widget tree, as the widget library hands it to Android, as HTML. Android lays the real
// widget out itself, so this is an approximation for looking at the design on a computer and for
// the picture in Android's widget picker (npm run widget:preview). The app never uses it.

type Sides = { left: number; top: number; right: number; bottom: number };
type Corners = { topLeft: number; topRight: number; bottomLeft: number; bottomRight: number };

export type WidgetTreeNode = {
  type: string;
  props: Record<string, unknown>;
  children?: WidgetTreeNode[];
};

// Android Gravity flags.
const HORIZONTAL_MASK = 0x800007;
const END = 0x800005;
const CENTER_HORIZONTAL = 0x1;
const VERTICAL_MASK = 0x70;
const CENTER_VERTICAL = 0x10;
const BOTTOM = 0x50;

const escapeHtml = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** "#AARRGGBB" (Android) or "#RRGGBB" to a CSS colour. */
export function cssColor(color: string): string {
  if (/^#[0-9a-f]{8}$/i.test(color)) {
    const alpha = parseInt(color.slice(1, 3), 16) / 255;
    const [r, g, b] = [3, 5, 7].map((at) => parseInt(color.slice(at, at + 2), 16));
    return `rgba(${r}, ${g}, ${b}, ${Number(alpha.toFixed(3))})`;
  }
  return color;
}

const LEXEND_WEIGHTS: Record<string, number> = {
  Lexend_400Regular: 400,
  Lexend_500Medium: 500,
  Lexend_600SemiBold: 600,
  Lexend_700Bold: 700,
};

function placement(
  orientation: 'row' | 'column',
  gravity: number | undefined,
): Record<string, string> {
  const g = gravity ?? 0x800003 | 0x30;
  const horizontal =
    (g & HORIZONTAL_MASK) === END
      ? 'flex-end'
      : (g & HORIZONTAL_MASK) === CENTER_HORIZONTAL
        ? 'center'
        : 'flex-start';
  const vertical =
    (g & VERTICAL_MASK) === BOTTOM
      ? 'flex-end'
      : (g & VERTICAL_MASK) === CENTER_VERTICAL
        ? 'center'
        : 'flex-start';
  return orientation === 'row'
    ? { 'justify-content': horizontal, 'align-items': vertical }
    : { 'justify-content': vertical, 'align-items': horizontal };
}

function boxStyle(props: Record<string, unknown>, parent: 'row' | 'column' | null) {
  const css: Record<string, string> = { 'box-sizing': 'border-box' };
  const size = (key: 'width' | 'height') => {
    const value = props[key];
    if (typeof value === 'number') css[key] = `${value}px`;
    else if (value === 'match_parent') {
      const isMainAxis = (parent === 'row') === (key === 'width');
      if (parent === null || !isMainAxis) css[key] = '100%';
      else css.flex = '1 1 0';
    }
  };
  size('width');
  size('height');
  if (typeof props.weight === 'number') {
    css.flex = `${props.weight} 1 0`;
    css['min-width'] = '0';
  }
  if (typeof props.backgroundColor === 'string') css.background = cssColor(props.backgroundColor);
  const sides = (name: string, value: unknown) => {
    if (!value) return;
    const s = value as Sides;
    css[name] = `${s.top}px ${s.right}px ${s.bottom}px ${s.left}px`;
  };
  sides('padding', props.padding);
  sides('margin', props.margin);
  if (props.borderWidth) {
    const width = props.borderWidth as Sides;
    const color = (props.borderColor ?? {}) as Partial<Record<keyof Sides, string>>;
    for (const side of ['top', 'right', 'bottom', 'left'] as const) {
      if (width[side] > 0) {
        css[`border-${side}`] = `${width[side]}px solid ${cssColor(color[side] ?? '#000000')}`;
      }
    }
  }
  if (props.borderRadius) {
    const r = props.borderRadius as Corners;
    css['border-radius'] = `${r.topLeft}px ${r.topRight}px ${r.bottomRight}px ${r.bottomLeft}px`;
    css.overflow = 'hidden';
  }
  return css;
}

const styleAttribute = (css: Record<string, string>) =>
  Object.entries(css)
    .map(([key, value]) => `${key}: ${value}`)
    .join('; ');

/** The node and everything under it as HTML. */
export function widgetTreeHtml(
  node: WidgetTreeNode,
  parent: 'row' | 'column' | null = null,
): string {
  const { props } = node;
  const css = boxStyle(props, parent);
  const label =
    typeof props.accessibilityLabel === 'string'
      ? ` aria-label="${escapeHtml(props.accessibilityLabel)}"`
      : '';

  if (node.type === 'TextWidget') {
    const family = typeof props.fontFamily === 'string' ? props.fontFamily : '';
    css['font-family'] = LEXEND_WEIGHTS[family] ? 'Lexend, sans-serif' : 'Roboto, sans-serif';
    css['font-weight'] = String(LEXEND_WEIGHTS[family] ?? 400);
    css['font-size'] = `${props.fontSize ?? 12}px`;
    css['line-height'] = '1.2';
    if (typeof props.color === 'string') css.color = cssColor(props.color);
    if (props.maxLines === 1) {
      css['white-space'] = 'nowrap';
      css.overflow = 'hidden';
      if (props.truncate === 'END') css['text-overflow'] = 'ellipsis';
    }
    return `<div style="${styleAttribute(css)}">${escapeHtml(String(props.text ?? ''))}</div>`;
  }

  if (node.type === 'SvgWidget') {
    const svg = typeof props.svgString === 'string' ? props.svgString : '';
    const sized = svg.replace('<svg ', '<svg width="100%" height="100%" ');
    return `<div style="${styleAttribute(css)}">${sized}</div>`;
  }

  const orientation = props.orientation === 'HORIZONTAL' ? 'row' : 'column';
  Object.assign(css, { display: 'flex', 'flex-direction': orientation });
  Object.assign(css, placement(orientation, props.gravity as number | undefined));
  const children: string[] = (node.children ?? []).map((child) =>
    widgetTreeHtml(child, orientation),
  );
  return `<div${label} style="${styleAttribute(css)}">${children.join('')}</div>`;
}

/**
 * A whole page showing the widget at `width` × `height` dp, one CSS pixel per dp. `fontCss` is
 * where Lexend comes from, such as @font-face rules for the font files.
 */
export function widgetPreviewPage(
  node: WidgetTreeNode,
  options: { width: number; height: number; background: string; fontCss: string },
): string {
  const { width, height, background, fontCss } = options;
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Widget preview</title>
<style>${fontCss}
body{margin:0;background:${background}}#widget{width:${width}px;height:${height}px}</style>
</head><body><div id="widget">${widgetTreeHtml(node)}</div></body></html>
`;
}
