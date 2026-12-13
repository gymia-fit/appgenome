import { useId, useMemo } from 'react';
import Svg, { Defs, Mask, Path, Rect } from 'react-native-svg';
import { LOGO_GRID, logoFor, logoTones, MASK_CUT, MASK_KEEP, pathOf, type LogoMark as Mark, type LogoRecipe } from '../../engine/logo';
import { useApp } from '../../runtime/app-context';
import { useTheme } from '../../runtime/theme';

/**
 * A logo mark grown from the brand (engine/logo.ts): its style picks the
 * recipe, its fingerprint the variant, the palette the colours. Every mark
 * meets the logo rules (checkLogo): a few shapes, at most three colours,
 * details that hold at 16 px, its weight in the middle. Use it where a brand
 * has no logo of its own yet.
 */
export const LogoMark = ({ size, mark: given, recipe, primary, second }: {
  size: number;
  /** A mark to draw instead of the brand's. */
  mark?: Mark;
  /** Force a recipe (the brand's best fits are used otherwise). */
  recipe?: LogoRecipe;
  /** Colours instead of the theme's accent and second colour. */
  primary?: `#${string}`;
  second?: `#${string}`;
}) => {
  const theme = useTheme();
  const { spec } = useApp();
  const id = `m${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const mark = useMemo(() => given ?? logoFor(spec.fingerprint, spec.brand.vector, recipe), [given, spec.fingerprint, spec.brand.vector, recipe]);
  const tones = useMemo(() => logoTones(primary ?? theme.colors.accent, second ?? (theme.colors.secondary !== theme.colors.accent ? theme.colors.secondary : undefined)), [primary, second, theme.colors.accent, theme.colors.secondary]);
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${LOGO_GRID} ${LOGO_GRID}`}>
      <Defs>
        {mark.layers.map((l, i) =>
          l.cuts?.length ? (
            <Mask key={i} id={`${id}c${i}`} maskUnits="userSpaceOnUse" x={0} y={0} width={LOGO_GRID} height={LOGO_GRID}>
              <Rect width={LOGO_GRID} height={LOGO_GRID} fill={MASK_KEEP} />
              {l.cuts.map((c, j) => <Path key={j} d={pathOf(c)} fill={MASK_CUT} fillRule="evenodd" />)}
            </Mask>
          ) : null,
        )}
      </Defs>
      {mark.layers.map((l, i) => <Path key={i} d={pathOf(l.shape)} fill={tones[l.tone]} fillRule="evenodd" mask={l.cuts?.length ? `url(#${id}c${i})` : undefined} />)}
    </Svg>
  );
};
