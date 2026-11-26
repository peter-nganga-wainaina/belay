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
  bell: (
    <Path
      d="M6 16v-5a6 6 0 0 1 12 0v5l2 2H4zM10 20.5a2 2 0 0 0 4 0"
      strokeWidth={2}
      strokeLinejoin="round"
    />
  ),
};

export type IconName = keyof typeof glyphs;

type Props = { name: IconName; color: string; size?: number };

export function Icon({ name, color, size = 24 }: Props) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      {glyphs[name]}
    </Svg>
  );
}
