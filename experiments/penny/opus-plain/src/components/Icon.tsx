import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { colors } from '../theme';

export type IconName =
  | 'overview'
  | 'transactions'
  | 'budgets'
  | 'accounts'
  | 'settings'
  | 'plus'
  | 'search'
  | 'back'
  | 'close'
  | 'chevron'
  | 'check';

type Props = { name: IconName; size?: number; color?: string };

/** Simple line icons. Always decorative: the surrounding control carries the label. */
export const Icon = ({ name, size = 24, color = colors.text }: Props) => {
  const stroke = { stroke: color, strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {name === 'overview' && (
        <>
          <Rect x="3" y="3" width="7" height="9" rx="1.5" {...stroke} />
          <Rect x="14" y="3" width="7" height="5" rx="1.5" {...stroke} />
          <Rect x="14" y="12" width="7" height="9" rx="1.5" {...stroke} />
          <Rect x="3" y="16" width="7" height="5" rx="1.5" {...stroke} />
        </>
      )}
      {name === 'transactions' && <Path d="M4 6h16M4 12h16M4 18h10" {...stroke} />}
      {name === 'budgets' && (
        <>
          <Circle cx="12" cy="12" r="9" {...stroke} />
          <Path d="M12 3v9l6.4 6.4" {...stroke} />
        </>
      )}
      {name === 'accounts' && (
        <>
          <Rect x="2.5" y="5" width="19" height="14" rx="2" {...stroke} />
          <Path d="M2.5 10h19M6.5 15h4" {...stroke} />
        </>
      )}
      {name === 'settings' && (
        <>
          <Circle cx="12" cy="12" r="3" {...stroke} />
          <Path
            d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"
            {...stroke}
          />
        </>
      )}
      {name === 'plus' && <Path d="M12 5v14M5 12h14" {...stroke} />}
      {name === 'search' && (
        <>
          <Circle cx="11" cy="11" r="7" {...stroke} />
          <Path d="M20 20l-4-4" {...stroke} />
        </>
      )}
      {name === 'back' && <Path d="M15 18l-6-6 6-6" {...stroke} />}
      {name === 'chevron' && <Path d="M9 18l6-6-6-6" {...stroke} />}
      {name === 'close' && <Path d="M6 6l12 12M18 6L6 18" {...stroke} />}
      {name === 'check' && <Path d="M5 12.5l4.5 4.5L19 7.5" {...stroke} />}
    </Svg>
  );
};
