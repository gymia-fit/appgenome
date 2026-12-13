import { contrastRatio, type ColorTokens, type Hex } from '../../engine/color';
import type { DesignPlatform } from '../../engine/platform';
import type { ActionTone, Emphasis } from '../../engine/spec';

/**
 * Emphasis and tone: two separate facts about an action (docs/architecture/engine-layers.md, L2 and L4).
 *
 * - emphasis: how much the action matters on its screen. At most one `high`
 *   action and two `medium` ones per screen, sheet or dialog (rules
 *   one-primary and medium-budget); the rest are `low`.
 * - tone: what kind of action it is. `brand` for the app's own actions,
 *   `neutral` for quiet ones, `danger` for destructive ones. A destructive
 *   action can be high or low emphasis.
 *
 * The developer says only these two; the engine draws them the way each
 * platform does: high = filled everywhere; medium = tinted on iOS, tonal on
 * Android, outlined on the web; low = plain text.
 */
export type { ActionTone, Emphasis } from '../../engine/spec';

/** The older single prop, kept as a shorthand: each kind is one emphasis and one tone. */
export type ButtonKind = 'primary' | 'secondary' | 'ghost' | 'danger';

export const KIND_EMPHASIS: Readonly<Record<ButtonKind, { emphasis: Emphasis; tone: ActionTone }>> = {
  primary: { emphasis: 'high', tone: 'brand' },
  secondary: { emphasis: 'medium', tone: 'neutral' },
  ghost: { emphasis: 'low', tone: 'brand' },
  danger: { emphasis: 'high', tone: 'danger' },
};

/** Explicit emphasis and tone win; otherwise the kind decides; nothing at all is a high brand action. */
export const resolveEmphasis = (given: { kind?: ButtonKind; emphasis?: Emphasis; tone?: ActionTone }): { emphasis: Emphasis; tone: ActionTone } => {
  const fromKind = KIND_EMPHASIS[given.kind ?? 'primary'];
  return { emphasis: given.emphasis ?? fromKind.emphasis, tone: given.tone ?? fromKind.tone };
};

/** The legacy kind an emphasis and tone stand for (data-kind, which other design checks read). */
export const kindOf = (emphasis: Emphasis, tone: ActionTone): ButtonKind =>
  emphasis === 'high' ? (tone === 'danger' ? 'danger' : 'primary') : emphasis === 'medium' ? 'secondary' : 'ghost';

/** How a medium action is drawn: a soft fill on iOS (tinted) and Android (tonal), an outline on the web. */
export const mediumStyleFor = (platform: DesignPlatform | undefined): 'fill' | 'outline' => (platform === 'web' ? 'outline' : 'fill');

export type ButtonTreatment = {
  background: Hex | 'transparent';
  foreground: Hex;
  /** Null when the button has no outline. */
  border: Hex | null;
};

/**
 * The colours of one button, from the brand's colour roles. Every text colour
 * is one the palette already holds to its contrast target on that background
 * (engine/color.ts CONTRAST_RULES), so no treatment can fail contrast.
 */
export const buttonTreatment = (
  colors: ColorTokens,
  strongBorder: Hex,
  platform: DesignPlatform | undefined,
  emphasis: Emphasis,
  tone: ActionTone,
): ButtonTreatment => {
  // Ink on the page: the tone's colour as text, at 4.5:1 on the surface.
  const ink: Hex = tone === 'brand' ? colors.accentText : tone === 'danger' ? colors.danger : colors.text;
  if (emphasis === 'high') {
    if (tone === 'brand') return { background: colors.accent, foreground: colors.onAccent, border: null };
    if (tone === 'danger') return { background: colors.danger, foreground: onFill(colors, colors.danger), border: null };
    // Neutral high: the page's own text colour as the fill, its surface as the ink.
    return { background: colors.text, foreground: colors.surface, border: null };
  }
  if (emphasis === 'medium') {
    // Danger has no soft fill in the palette yet: it is outlined everywhere.
    if (mediumStyleFor(platform) === 'outline' || tone === 'danger') return { background: 'transparent', foreground: ink, border: tone === 'neutral' ? strongBorder : ink };
    if (tone === 'brand') return { background: colors.accentSoft, foreground: colors.accentText, border: null };
    return { background: colors.surfaceAlt, foreground: colors.text, border: null };
  }
  return { background: 'transparent', foreground: ink, border: null };
};

/** Text on a filled colour: whichever of the surface and the text colour reads better on it. */
const onFill = (colors: ColorTokens, fill: Hex): Hex => (contrastRatio(colors.surface, fill) >= contrastRatio(colors.text, fill) ? colors.surface : colors.text);
