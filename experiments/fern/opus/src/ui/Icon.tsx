import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { colors } from '../theme/theme';

export type IconName =
  | 'droplet'
  | 'sprout'
  | 'leaf'
  | 'calendar'
  | 'settings'
  | 'sun'
  | 'search'
  | 'plus'
  | 'check'
  | 'chevronRight'
  | 'chevronLeft'
  | 'chevronDown'
  | 'arrowLeft'
  | 'close'
  | 'trash'
  | 'pencil'
  | 'bell'
  | 'clock'
  | 'home'
  | 'ruler'
  | 'undo'
  | 'alert';

type Props = { name: IconName; size?: number; color?: string; strokeWidth?: number; filled?: boolean };

/** Line icons drawn on a 24-unit grid. Decorative: the control that holds one carries the label. */
export function Icon({ name, size = 24, color = colors.onSurface, strokeWidth = 2, filled = false }: Props) {
  const stroke = { stroke: color, strokeWidth, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };
  const fill = filled ? color : 'none';
  let body;
  switch (name) {
    case 'droplet':
      body = <Path {...stroke} fill={fill} d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z" />;
      break;
    case 'sprout':
      body = (
        <>
          <Path {...stroke} d="M7 20h10" />
          <Path {...stroke} d="M10 20c5.5-2.5.8-6.4 3-10" />
          <Path {...stroke} fill={fill} d="M9.5 9.4c1.1.8 1.8 2.2 2.3 3.7-2 .4-3.5.4-4.8-.3-1.2-.6-2.3-1.9-3-4.2 2.8-.5 4.4 0 5.5.8z" />
          <Path {...stroke} fill={fill} d="M14.1 6a7 7 0 0 0-1.1 4c1.9-.1 3.3-.6 4.3-1.4 1-1 1.6-2.3 1.7-4.6-2.7.1-4 1-4.9 2z" />
        </>
      );
      break;
    case 'leaf':
      body = (
        <>
          <Path {...stroke} fill={fill} d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
          <Path {...stroke} stroke={filled ? colors.white : color} d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
        </>
      );
      break;
    case 'calendar':
      body = (
        <>
          <Rect {...stroke} fill={fill} x={3} y={4} width={18} height={18} rx={2} />
          <Path {...stroke} d="M16 2v4M8 2v4" />
          <Path {...stroke} stroke={filled ? colors.white : color} d="M3 10h18" />
        </>
      );
      break;
    case 'settings':
      body = (
        <>
          <Path
            {...stroke}
            fill={fill}
            d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"
          />
          <Circle {...stroke} stroke={filled ? colors.white : color} cx={12} cy={12} r={3} />
        </>
      );
      break;
    case 'sun':
      body = (
        <>
          <Circle {...stroke} fill={fill} cx={12} cy={12} r={4} />
          <Path {...stroke} d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
        </>
      );
      break;
    case 'search':
      body = (
        <>
          <Circle {...stroke} cx={11} cy={11} r={8} />
          <Path {...stroke} d="m21 21-4.3-4.3" />
        </>
      );
      break;
    case 'plus':
      body = <Path {...stroke} d="M5 12h14M12 5v14" />;
      break;
    case 'check':
      body = <Path {...stroke} d="M20 6 9 17l-5-5" />;
      break;
    case 'chevronRight':
      body = <Path {...stroke} d="m9 18 6-6-6-6" />;
      break;
    case 'chevronLeft':
      body = <Path {...stroke} d="m15 18-6-6 6-6" />;
      break;
    case 'chevronDown':
      body = <Path {...stroke} d="m6 9 6 6 6-6" />;
      break;
    case 'arrowLeft':
      body = <Path {...stroke} d="m12 19-7-7 7-7M19 12H5" />;
      break;
    case 'close':
      body = <Path {...stroke} d="M18 6 6 18M6 6l12 12" />;
      break;
    case 'trash':
      body = <Path {...stroke} d="M3 6h18M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2M10 11v6M14 11v6" />;
      break;
    case 'pencil':
      body = <Path {...stroke} d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5ZM15 5l4 4" />;
      break;
    case 'bell':
      body = <Path {...stroke} fill={fill} d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0" />;
      break;
    case 'clock':
      body = (
        <>
          <Circle {...stroke} cx={12} cy={12} r={10} />
          <Path {...stroke} d="M12 6v6l4 2" />
        </>
      );
      break;
    case 'home':
      body = <Path {...stroke} fill={fill} d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" />;
      break;
    case 'ruler':
      body = <Path {...stroke} d="M8 3v18M16 3v18M8 7h3M8 11h3M8 15h3M16 7h-3M16 11h-3M16 15h-3" />;
      break;
    case 'undo':
      body = <Path {...stroke} d="M9 14 4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />;
      break;
    case 'alert':
      body = (
        <>
          <Circle {...stroke} cx={12} cy={12} r={10} />
          <Path {...stroke} d="M12 8v4M12 16h.01" />
        </>
      );
      break;
  }
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" accessible={false} importantForAccessibility="no-hide-descendants">
      {body}
    </Svg>
  );
}
