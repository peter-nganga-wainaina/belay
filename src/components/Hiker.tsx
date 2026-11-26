import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';

import { useTheme } from '@/theme/useTheme';

const BOOTS = '#2b1a12';
const SKIN = '#8a5a3c';

/** The little hiker from the prototype, 34 × 42. */
export function Hiker() {
  const palette = useTheme();
  return (
    <Svg width={34} height={42} viewBox="0 0 34 42">
      <Line x1={27} y1={17} x2={31} y2={40} stroke={BOOTS} strokeWidth={2} strokeLinecap="round" />
      <Rect x={7} y={14} width={10} height={15} rx={3} fill={palette.maroon} />
      <Line
        x1={15}
        y1={29}
        x2={13}
        y2={40}
        stroke={BOOTS}
        strokeWidth={3.5}
        strokeLinecap="round"
      />
      <Line
        x1={21}
        y1={29}
        x2={24}
        y2={40}
        stroke={BOOTS}
        strokeWidth={3.5}
        strokeLinecap="round"
      />
      <Rect x={12} y={13} width={13} height={18} rx={5} fill={palette.flame} />
      <Circle cx={19} cy={8} r={6} fill={SKIN} />
      <Path d="M12.5 6.5a6.5 4 0 0 1 13 0z" fill={palette.maroon} />
      <Line
        x1={24}
        y1={18}
        x2={28}
        y2={21}
        stroke={palette.flame}
        strokeWidth={3}
        strokeLinecap="round"
      />
    </Svg>
  );
}
