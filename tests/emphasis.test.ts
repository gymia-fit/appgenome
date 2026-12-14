import { describe, expect, it } from 'vitest';
import { buttonTreatment, kindOf, mediumStyleFor, resolveEmphasis } from '../src/archetypes/ui/emphasis';
import { contrastRatio, derivePalette, type ColorTokens } from '../src/engine/color';
import { checkActions } from '../src/engine/validate';
import { ScreenSpecSchema } from '../src/engine/spec';

const colors: ColorTokens = derivePalette('#2f6fde', 'light');
const strong = '#767676';

describe('emphasis and tone', () => {
  it('the older kind is a shorthand for one emphasis and one tone', () => {
    expect(resolveEmphasis({})).toEqual({ emphasis: 'high', tone: 'brand' });
    expect(resolveEmphasis({ kind: 'secondary' })).toEqual({ emphasis: 'medium', tone: 'neutral' });
    expect(resolveEmphasis({ kind: 'ghost' })).toEqual({ emphasis: 'low', tone: 'brand' });
    expect(resolveEmphasis({ kind: 'danger' })).toEqual({ emphasis: 'high', tone: 'danger' });
  });

  it('explicit emphasis and tone win over the kind', () => {
    expect(resolveEmphasis({ kind: 'primary', emphasis: 'low', tone: 'danger' })).toEqual({ emphasis: 'low', tone: 'danger' });
  });

  it('maps back to the kind other checks read', () => {
    expect(kindOf('high', 'brand')).toBe('primary');
    expect(kindOf('high', 'danger')).toBe('danger');
    expect(kindOf('medium', 'brand')).toBe('secondary');
    expect(kindOf('low', 'neutral')).toBe('ghost');
  });

  it('medium is a soft fill on iOS and Android, an outline on the web', () => {
    expect(mediumStyleFor('ios')).toBe('fill');
    expect(mediumStyleFor('android')).toBe('fill');
    expect(mediumStyleFor('web')).toBe('outline');
    expect(buttonTreatment(colors, strong, 'ios', 'medium', 'brand')).toEqual({ background: colors.brandContainer, foreground: colors.onBrandContainer, border: null });
    expect(buttonTreatment(colors, strong, 'android', 'medium', 'danger')).toEqual({ background: colors.dangerContainer, foreground: colors.onDangerContainer, border: null });
    expect(buttonTreatment(colors, strong, 'web', 'medium', 'brand')).toEqual({ background: 'transparent', foreground: colors.brandText, border: colors.brandText });
    expect(buttonTreatment(colors, strong, 'web', 'medium', 'neutral').border).toBe(strong);
  });

  it('high is filled and low is plain on every platform', () => {
    for (const platform of ['ios', 'android', 'web'] as const) {
      expect(buttonTreatment(colors, strong, platform, 'high', 'brand')).toEqual({ background: colors.brand, foreground: colors.onBrand, border: null });
      expect(buttonTreatment(colors, strong, platform, 'low', 'brand')).toEqual({ background: 'transparent', foreground: colors.brandText, border: null });
    }
  });

  it('every treatment keeps its text readable (4.5:1), light and dark, across hues', () => {
    for (const palette of ['#2f6fde', '#e4572e', '#17a398', '#f2c14e'].flatMap((p) => [derivePalette(p as `#${string}`, 'light'), derivePalette(p as `#${string}`, 'dark')]))
    for (const platform of ['ios', 'android', 'web'] as const)
      for (const emphasis of ['high', 'medium', 'low'] as const)
        for (const tone of ['brand', 'neutral', 'danger'] as const) {
          const t = buttonTreatment(palette, strong, platform, emphasis, tone);
          const on = t.background === 'transparent' ? palette.surface : t.background;
          expect(contrastRatio(t.foreground, on), `${platform} ${emphasis} ${tone}`).toBeGreaterThanOrEqual(4.5);
        }
  });
});

describe('screen actions in the spec', () => {
  it('a screen may declare ranked actions; tone defaults to brand', () => {
    const screen = ScreenSpecSchema.parse({ archetype: 'x', blocks: [], actions: [{ id: 'save', rank: 'high' }] });
    expect(screen.actions).toEqual([{ id: 'save', rank: 'high', tone: 'brand' }]);
  });

  it('one high and two medium actions pass', () => {
    expect(
      checkActions(
        [
          { id: 'save', rank: 'high', tone: 'brand' },
          { id: 'share', rank: 'medium', tone: 'brand' },
          { id: 'copy', rank: 'medium', tone: 'neutral' },
          { id: 'delete', rank: 'low', tone: 'danger' },
        ],
        'screens.x.actions',
      ),
    ).toEqual([]);
  });

  it('a second high action, a third medium one and a repeated id are errors', () => {
    const issues = checkActions(
      [
        { id: 'save', rank: 'high', tone: 'brand' },
        { id: 'publish', rank: 'high', tone: 'brand' },
        { id: 'a', rank: 'medium', tone: 'brand' },
        { id: 'b', rank: 'medium', tone: 'brand' },
        { id: 'c', rank: 'medium', tone: 'brand' },
        { id: 'a', rank: 'low', tone: 'brand' },
      ],
      'screens.x.actions',
    );
    expect(issues.map((i) => i.code).sort()).toEqual(['action.duplicate', 'action.high', 'action.medium']);
    expect(issues.every((i) => i.level === 'error')).toBe(true);
  });
});
