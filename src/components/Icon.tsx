import Svg, { Circle, G, Path, Rect } from 'react-native-svg';

// Line icons ported from the <symbol> set in prototype.html (24×24 viewBox).
const glyphs = {
  home: <Path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z" strokeWidth={2} strokeLinejoin="round" />,
  flag: (
    <Path
      d="M5 21V4h12l-2.5 4L17 12H5"
      strokeWidth={2}
      strokeLinejoin="round"
      strokeLinecap="round"
    />
  ),
  chevronUp: (
    <Path d="M6 15l6-6 6 6" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
  ),
  chevronDown: (
    <Path d="M6 9l6 6 6-6" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
  ),
  chevronLeft: (
    <Path d="M15 6l-6 6 6 6" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
  ),
  chevronRight: (
    <Path d="M9 6l6 6-6 6" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
  ),
  plus: <Path d="M12 5v14M5 12h14" strokeWidth={3} strokeLinecap="round" />,
  people: (
    <G strokeWidth={2} strokeLinecap="round">
      <Circle cx={9} cy={8} r={3.2} />
      <Circle cx={17} cy={9} r={2.6} />
      <Path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M15.5 14.4c2.9 0 5.5 2 5.5 5" />
    </G>
  ),
  check: (
    <Path d="M5 12.5l4.5 4.5L19 7.5" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
  ),
  lock: (
    <G strokeWidth={2.2}>
      <Rect x={5} y={11} width={14} height={10} rx={2.5} />
      <Path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </G>
  ),
  eye: (
    <G strokeWidth={2}>
      <Path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" />
      <Circle cx={12} cy={12} r={3} />
    </G>
  ),
  flame: (
    <G stroke="none">
      <Path
        fill="currentColor"
        d="M12.3 2.2c.4 3 2.4 4.6 4 6.6 1.5 1.8 2.7 3.8 2.7 6.4A7 7 0 0 1 5 15.2c0-2.6 1.3-4.6 2.9-6 .1 1.7.9 3 2.2 3.6-.5-3.6.4-7.6 2.2-10.6z"
      />
      <Path
        fill="#fff"
        fillOpacity={0.45}
        d="M12 21a3.2 3.2 0 0 1-3.2-3.3c0-1.7 1.4-2.8 2.3-4 .3 1.2 1 1.8 1.8 2 .2-.9.8-1.6 1.4-2.1.7 1.2.9 2.4.9 3.6A3.2 3.2 0 0 1 12 21z"
      />
    </G>
  ),
  bolt: <Path stroke="none" fill="currentColor" d="M13.5 2 5 13.5h6L10 22l9-12h-6.2z" />,
  heart: (
    <Path
      stroke="none"
      fill="currentColor"
      d="M12 20.5s-8-4.7-8-10.6A4.4 4.4 0 0 1 12 7a4.4 4.4 0 0 1 8 2.9c0 5.9-8 10.6-8 10.6z"
    />
  ),
  back: <Path d="M15 5l-7 7 7 7" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />,
  calendar: (
    <G strokeWidth={2} strokeLinecap="round">
      <Rect x={3.5} y={5} width={17} height={15.5} rx={3} />
      <Path d="M3.5 10h17M8 3v4M16 3v4" />
    </G>
  ),
  bell: (
    <Path
      d="M6 16v-5a6 6 0 0 1 12 0v5l2 2H4zM10 20.5a2 2 0 0 0 4 0"
      strokeWidth={2}
      strokeLinejoin="round"
    />
  ),
  person: (
    <G strokeWidth={2} strokeLinecap="round">
      <Circle cx={12} cy={8} r={4} />
      <Path d="M4 21c1-4 4-6 8-6s7 2 8 6" />
    </G>
  ),
  // A speech bubble, for Claude.
  chat: (
    <Path
      d="M5 4h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-7l-5 4v-4H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z"
      strokeWidth={2}
      strokeLinejoin="round"
    />
  ),
  widget: (
    <G strokeWidth={2}>
      <Rect x={3} y={3} width={8} height={8} rx={2} />
      <Rect x={13} y={3} width={8} height={8} rx={2} />
      <Rect x={3} y={13} width={18} height={8} rx={2} />
    </G>
  ),
};

export type IconName = keyof typeof glyphs;

type Props = { name: IconName; color: string; size?: number };

export function Icon({ name, color, size = 24 }: Props) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} color={color}>
      {glyphs[name]}
    </Svg>
  );
}
