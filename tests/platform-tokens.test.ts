import { describe, expect, it } from 'vitest';
import { derivePalette, type Hex } from '../src/engine/color';
import { checkDesignRules, designSystem, intentFrom } from '../src/engine/design-rules';
import { PLATFORMS, type DesignPlatform } from '../src/engine/platform';
import { PLATFORM_PROFILE } from '../src/engine/platform-profile';
import { specFor } from '../src/engine/platform-spec';
import { seededRandom, STYLE_DIMS, type StyleVector } from '../src/engine/vector';
import { experiment, flattenTokens, systemOf } from '../src/library/engine';
import { buildTokenMap, chainOf, downstream, tokenGroup } from '../src/library/graph';
import { gymSpec } from './fixtures/gyms';

const spec = gymSpec('iron-forge');

describe('the platform reaches every layer, not only component variants', () => {
  it('a spec without a platform keeps the values it had before platforms reached the tokens', () => {
    const s = systemOf({ ...spec, platform: undefined });
    expect(s.type.body.size).toBe(16);
    expect(s.ui.hit).toBe(44);
    expect(PLATFORM_PROFILE.none.button.regular).toBe(48);
  });

  it('each platform sets its own ground: body, touch, heights, margins, tempo, hover and haptics', () => {
    // A brand that moves (iron-forge is still), so tempo shows.
    const moving = { ...spec, tokens: { ...spec.tokens, motion: 'gentle' as const } };
    const sys = Object.fromEntries(PLATFORMS.map((p) => [p, systemOf(specFor(moving, p))])) as Record<DesignPlatform, ReturnType<typeof systemOf>>;
    expect(sys.ios.type.body.size).toBe(17);
    expect(sys.android.ui.hit).toBe(48);
    expect(sys.android.size.tabBar).toBe(80);
    expect(sys.android.size.input).toBe(56);
    expect(sys.web.state.hover).toBeGreaterThan(0);
    expect(sys.ios.state.hover).toBe(0);
    expect(sys.web.ui.haptic).toBe('none');
    expect(sys.web.ui.motion.roles.push.duration).toBeLessThan(sys.ios.ui.motion.roles.push.duration);
    expect(sys.web.ui.space.gutter).toBeGreaterThan(sys.android.ui.space.gutter);
  });

  it('switching platform moves many token groups, a big change through the chain', () => {
    for (const [from, to] of [['ios', 'android'], ['android', 'web'], ['web', 'ios']] as const) {
      const groups = new Set(experiment(specFor(spec, from), 'platform', to).changes.map((c) => tokenGroup(c.path)));
      expect(groups.size, `${from} → ${to}: ${[...groups].join(', ')}`).toBeGreaterThanOrEqual(8);
    }
  });

  it('in the network, Platform reaches most components, through tokens and through their variants', () => {
    const drawn = specFor(spec, 'ios');
    const map = buildTokenMap(drawn);
    const components = map.nodes.filter((n) => n.id.startsWith('c:'));
    const reach = [...downstream(map, ['in:platform'])].filter((id) => id.startsWith('c:'));
    expect(reach.length / components.length).toBeGreaterThan(0.8);
    expect(map.edges.some((e) => e.from === 'in:platform' && e.to.startsWith('c:'))).toBe(true);
    const chain = chainOf(map, drawn, 'platform', 'android');
    expect([...chain.step.keys()].filter((k) => k.startsWith('c:')).length).toBeGreaterThan(components.length / 2);
  });

  it('300 random brands break no design rule on any platform, in either scheme', () => {
    const random = seededRandom(7);
    const failures: string[] = [];
    for (let i = 0; i < 100; i += 1) {
      const v = Object.fromEntries(STYLE_DIMS.map((d) => [d, Math.round(random() * 100) / 100])) as StyleVector;
      const primary = `#${Math.floor(random() * 0xffffff).toString(16).padStart(6, '0')}` as Hex;
      for (const platform of PLATFORMS)
        for (const scheme of ['light', 'dark'] as const) {
          const intent = { ...intentFrom(v), platform };
          for (const f of checkDesignRules(designSystem(intent, derivePalette(primary, scheme, v.warmth, { elevation: intent.elevation })), scheme))
            if (f.level === 'error') failures.push(`${platform} ${primary} ${scheme}: ${f.message}`);
        }
    }
    expect(failures).toEqual([]);
  });

  it('the token map stays flat-token consistent per platform', () => {
    for (const p of PLATFORMS) expect(Object.keys(flattenTokens(systemOf(specFor(spec, p)))).length).toBeGreaterThan(50);
  });
});
