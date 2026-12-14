import Svg, { Circle, G, Path, Rect } from 'react-native-svg';
import { useTheme } from '../../src/ui';
import { layoutOf } from './look';

/**
 * Small drawings in the brand's colours, drawn on a 120-unit grid and scaled
 * to a token size. Geometry only: every colour is a theme role, so each brand
 * gets its own version. No images, nothing fetched.
 */

const GRID = '0 0 120 120';

type Art = 'clear' | 'list' | 'welcome' | 'stats';

export const Illustration = ({ kind, label }: { kind: Art; label: string }) => {
  const theme = useTheme();
  const c = theme.colors;
  const size = layoutOf(theme).art;
  const stroke = theme.ui.track.line;
  // A card with three lines, the middle one ticked: the shape every drawing builds on.
  const sheet = (
    <G>
      <Rect x="30" y="34" width="60" height="68" rx="10" fill={c.surface} stroke={c.outline} strokeWidth={stroke} />
      <Circle cx="44" cy="52" r="5" fill={c.brand} />
      <Path d="M41.5 52 l2 2 l4 -4" stroke={c.onAccent} strokeWidth={stroke} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <Rect x="54" y="49" width="26" height="6" rx="3" fill={c.surfaceSunken} />
      <Circle cx="44" cy="68" r="5" fill="none" stroke={c.outline} strokeWidth={stroke} />
      <Rect x="54" y="65" width="22" height="6" rx="3" fill={c.surfaceSunken} />
      <Circle cx="44" cy="84" r="5" fill="none" stroke={c.outline} strokeWidth={stroke} />
      <Rect x="54" y="81" width="18" height="6" rx="3" fill={c.surfaceSunken} />
    </G>
  );
  return (
    <Svg width={size} height={size} viewBox={GRID} accessibilityRole="image" accessibilityLabel={label}>
      <Circle cx="60" cy="62" r="54" fill={c.brandContainer} />
      {kind === 'clear' ? (
        <G>
          {/* A sun over an empty sheet: nothing left for today. */}
          <Circle cx="86" cy="30" r="12" fill={c.brand} />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
            <Path key={a} d="M86 12 v-6" stroke={c.brand} strokeWidth={stroke} strokeLinecap="round" transform={`rotate(${a} 86 30)`} />
          ))}
          <Rect x="24" y="46" width="56" height="56" rx="10" fill={c.surface} stroke={c.outline} strokeWidth={stroke} />
          <Path d="M38 74 l10 10 l18 -20" stroke={c.brand} strokeWidth={stroke + stroke} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </G>
      ) : null}
      {kind === 'list' ? (
        <G>
          {sheet}
          <Circle cx="92" cy="34" r="12" fill={c.brand} />
          <Path d="M92 28 v12 M86 34 h12" stroke={c.onAccent} strokeWidth={stroke} strokeLinecap="round" />
        </G>
      ) : null}
      {kind === 'welcome' ? (
        <G>
          {/* A logo (the drop) turning into an app (the sheet). */}
          <Circle cx="28" cy="36" r="14" fill={c.surface} stroke={c.brand} strokeWidth={stroke} />
          <Path d="M22 36 q6 -10 12 0 q-6 10 -12 0" fill={c.brand} />
          <Path d="M44 36 q10 0 14 8" stroke={c.outline} strokeWidth={stroke} fill="none" strokeLinecap="round" strokeDasharray="3 4" />
          {sheet}
        </G>
      ) : null}
      {kind === 'stats' ? (
        <G>
          <Rect x="26" y="70" width="14" height="30" rx="4" fill={c.surfaceSunken} />
          <Rect x="46" y="56" width="14" height="44" rx="4" fill={c.surfaceSunken} />
          <Rect x="66" y="44" width="14" height="56" rx="4" fill={c.brand} />
          <Rect x="86" y="30" width="14" height="70" rx="4" fill={c.surface} stroke={c.outline} strokeWidth={stroke} />
        </G>
      ) : null}
    </Svg>
  );
};
