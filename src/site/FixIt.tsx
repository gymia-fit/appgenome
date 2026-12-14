import { useCallback, useEffect, useMemo, useState } from 'react';
import { Platform, Text, View, type TextStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { DESIGN_CATALOG } from '../engine/design-catalog';
import { findFont } from '../engine/catalog';
import { contrastRatio } from '../engine/color';
import { personalise } from '../engine/personalise';
import { specFor } from '../engine/platform-spec';
import type { AppSpec } from '../engine/spec';
import { useReduceMotion } from '../runtime/a11y';
import { useFaces } from '../runtime/fonts';
import { themeFrom, type Theme } from '../runtime/theme';
import { BROKEN as B } from './broken';
import { Btn, T, usePreviewPlatform, useSite } from './chrome';
import { ZoomView } from '../archetypes/ui/zoom';
import { MiniApp, PREVIEW_EMS } from './MiniApp';
import { Themed } from './Themed';

/**
 * Before and after: the hero's screen with its theme broken on seven rules, and the
 * network that repairs it. Press Fix it and each broken rule lights up, moves
 * its tokens, the tokens reach the components that read them, and the screen
 * is redrawn with the generated value. Same brand as the page around it.
 */

type FixId = 'contrast' | 'tiny-text' | 'font-families' | 'tap-target' | 'accent-budget' | 'grid-4pt' | 'nested-radius';
type Fix = { id: FixId; title: string; tokens: readonly string[]; parts: readonly string[]; before: string; after: (t: Theme, spec: AppSpec) => string };

const ratio = (a: string, b: string) => `${contrastRatio(a as `#${string}`, b as `#${string}`).toFixed(1)}:1`;
const px = (n: number | undefined) => `${Math.round(n ?? 0)}`;

const FIXES: readonly Fix[] = [
  { id: 'contrast', title: 'Text too faint to read', tokens: ['colors.onSurface', 'colors.bg'], parts: ['Text', 'Card', 'List row'], before: ratio(B.text, B.bg), after: (t) => ratio(t.colors.onSurface, t.colors.bg) },
  { id: 'tiny-text', title: 'Text under 12 px', tokens: ['type.scale'], parts: ['Text', 'Button', 'List row'], before: '8 to 23 px, 5 sizes', after: (t) => `${px(t.type.caption.fontSize)} to ${px(t.type.number.fontSize)} px, one scale` },
  { id: 'font-families', title: 'Three typefaces', tokens: ['type.faces'], parts: ['Text', 'Button'], before: '3 faces', after: (_t, s) => findFont(DESIGN_CATALOG, s.tokens.font)?.label ?? 'one pairing' },
  { id: 'tap-target', title: 'Tap targets too small', tokens: ['ui.hit'], parts: ['Button', 'Chip', 'Switch', 'List row'], before: '12 to 26 px', after: (t) => `${px(t.ui.hit)} px or more` },
  { id: 'accent-budget', title: 'Five accent colours', tokens: ['colors.brand'], parts: ['Button', 'Chip', 'Switch', 'Progress'], before: '5 accents', after: (t) => `1 accent ${t.colors.brand}` },
  { id: 'grid-4pt', title: 'Spacing off the grid', tokens: ['ui.space'], parts: ['Card', 'List row'], before: '1, 3, 9, 13, 17, 22', after: (t) => [...new Set([t.ui.space.tight, t.ui.space.inline, t.ui.space.stack, t.ui.space.inset, t.ui.space.gutter].map(px))].join(', ') },
  { id: 'nested-radius', title: 'Corners that do not match', tokens: ['shape'], parts: ['Card', 'Chip', 'Button'], before: '0, 3, 14, 22', after: (t) => { const r = [...new Set([t.shape.surface, t.shape.chip, t.shape.button].map(px))]; return r.length === 1 ? `${r[0]} everywhere` : r.join(', '); } },
];

const TOKENS = [...new Set(FIXES.flatMap((f) => f.tokens))];
const PARTS = [...new Set(FIXES.flatMap((f) => f.parts))];
/** Links per fix: the rule lights, then its tokens, then its components, then the screen is redrawn. */
const STAGES = 4;
const STEP_MS = 240;
const DONE = FIXES.length * STAGES;
/** The narrowest the network gets, and when it sits beside the phone, in body-text lines. */
const ROW_EMS = 52;
/** The network's narrowest, in body-text ems: wide enough that no label is cut; a phone shows it fitted and zoomable. */
const NET_EMS = 38;

/** The theme the page's own brand generates, for an app (not the web page). */
const useAppTheme = (given: AppSpec): Theme => {
  const platform = usePreviewPlatform();
  const reduceMotion = useReduceMotion();
  const spec = useMemo(() => specFor(given, platform), [given, platform]);
  const theme = useMemo(() => themeFrom(personalise(spec, { reduceMotion }), DESIGN_CATALOG), [spec, reduceMotion]);
  const pairing = findFont(DESIGN_CATALOG, spec.tokens.font);
  useFaces(pairing ? [pairing.display.family, pairing.body.family] : ['inter']);
  return theme;
};

export const FixIt = ({ spec }: { spec: AppSpec }) => {
  const { theme: site, C } = useSite();
  const app = useAppTheme(spec);
  const reduceMotion = useReduceMotion();
  const [tick, setTick] = useState(-1);
  const [width, setWidth] = useState(0);
  const sp = site.ui.space;
  const em = site.type.body.fontSize ?? 0;

  const running = tick >= 0 && tick < DONE;
  useEffect(() => {
    if (!running) return;
    const t = setTimeout(() => setTick((n) => n + 1), STEP_MS);
    return () => clearTimeout(t);
  }, [running, tick]);

  const current = running ? Math.floor(tick / STAGES) : -1;
  const stage = running ? tick % STAGES : -1;
  const fixed = useMemo(() => new Set(FIXES.filter((_, i) => tick >= i * STAGES + STAGES - 1).map((f) => f.id)), [tick]);
  const broken = FIXES.length - fixed.size;

  const press = () => {
    if (running) return;
    if (tick >= DONE) setTick(-1);
    else setTick(reduceMotion ? DONE : 0);
  };

  const wide = width >= em * ROW_EMS;
  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={[{ gap: sp.section }, wide && { flexDirection: 'row', alignItems: 'flex-start' }]}>
      <View style={{ alignItems: 'center', gap: sp.stack }}>
        <BrokenApp spec={spec} fixed={fixed} width={em * PREVIEW_EMS} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: sp.stack }}>
          <Btn label={tick >= DONE ? 'Break it again' : running ? 'Fixing…' : 'Fix it'} onPress={press} />
          <T role="caption" bold color={broken === 0 ? C.ok : C.bad}>{broken === 0 ? 'All rules pass' : `${broken} rules broken`}</T>
        </View>
      </View>
      <View style={{ flex: wide ? 1 : undefined, minWidth: 0, gap: sp.stack }}>
        <Net current={current} stage={stage} fixed={fixed} />
        <Log t={app} spec={spec} current={current} fixed={fixed} />
      </View>
    </View>
  );
};

/* ------------------------------ the network ------------------------------ */

const COLS = [
  { title: 'Rules', ids: FIXES.map((f) => f.id) },
  { title: 'Tokens', ids: TOKENS },
  { title: 'Components', ids: PARTS },
] as const;

const Net = ({ current, stage, fixed }: { current: number; stage: number; fixed: ReadonlySet<FixId> }) => {
  const { theme, C } = useSite();
  const em = theme.type.body.fontSize ?? 0;
  const sp = theme.ui.space;
  const [w, setW] = useState(0);
  const width = Math.max(w, em * NET_EMS);
  const nodeH = theme.ui.hit * 0.7;
  const row = nodeH + sp.tight;
  const gap = sp.section * 1.5;
  // Inside the frame's padding on both sides, so the outer columns never touch its edge.
  const colW = (width - sp.inline * 2 - gap * 2) / 3;
  const tallest = Math.max(...COLS.map((c) => c.ids.length));
  const height = tallest * row;
  // The column titles' line, so the zoomed drawing knows its whole height.
  const titleH = (theme.type.micro.lineHeight ?? theme.type.micro.fontSize ?? 0) + sp.inline;
  const at = (col: 0 | 1 | 2, id: string) => {
    const ids: readonly string[] = COLS[col].ids;
    return { x: col * (colW + gap), y: ((tallest - ids.length) * row) / 2 + ids.indexOf(id) * row };
  };

  const active = current >= 0 ? FIXES[current] : null;
  const touched = (id: string, col: 1 | 2) => FIXES.some((f) => fixed.has(f.id) && (col === 1 ? f.tokens : f.parts).includes(id));
  const lit = (id: string, col: 1 | 2) => !!active && stage >= col && (col === 1 ? active.tokens : active.parts).includes(id);

  const edges = FIXES.flatMap((f, fi) => [
    ...f.tokens.map((tk) => ({ key: `${f.id}>${tk}`, a: at(0, f.id), b: at(1, tk), on: fi === current && stage >= 1, done: fixed.has(f.id) })),
    ...f.tokens.flatMap((tk) => f.parts.map((p) => ({ key: `${f.id}:${tk}>${p}`, a: at(1, tk), b: at(2, p), on: fi === current && stage >= 2, done: fixed.has(f.id) }))),
  ]);

  return (
    // Fitted to the screen and zoomable, never cut off or scrolled sideways (rule pan-zoom).
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)}>
    <ZoomView width={width} height={titleH + height} label="the rules network">
      <View style={{ width, height: titleH + height, gap: sp.inline, paddingHorizontal: sp.inline }}>
        <View style={{ flexDirection: 'row', gap }}>
          {COLS.map((c) => <T key={c.title} role="micro" faint bold style={{ width: colW, textTransform: 'uppercase' }}>{c.title}</T>)}
        </View>
        <View style={{ height }}>
          <Svg width={width} height={height} style={{ position: 'absolute', left: 0, top: 0 }} pointerEvents="none">
            {edges.map((e) => {
              const x1 = e.a.x + colW;
              const y1 = e.a.y + nodeH / 2;
              const x2 = e.b.x;
              const y2 = e.b.y + nodeH / 2;
              const mid = (x1 + x2) / 2;
              return (
                <Path
                  key={e.key}
                  d={`M${x1},${y1} C${mid},${y1} ${mid},${y2} ${x2},${y2}`}
                  stroke={e.on ? C.second : e.done ? C.ok : C.border}
                  strokeOpacity={e.on ? 1 : e.done ? 0.5 : 0.35}
                  strokeWidth={e.on ? 2 : 1}
                  fill="none"
                />
              );
            })}
          </Svg>
          {FIXES.map((f, i) => (
            <Node key={f.id} x={at(0, f.id).x} y={at(0, f.id).y} w={colW} h={nodeH} tone={i === current ? 'on' : fixed.has(f.id) ? 'ok' : 'bad'}>
              {`${fixed.has(f.id) ? '✓' : '✕'} ${f.id}`}
            </Node>
          ))}
          {TOKENS.map((id) => (
            <Node key={id} x={at(1, id).x} y={at(1, id).y} w={colW} h={nodeH} tone={lit(id, 1) ? 'on' : touched(id, 1) ? 'ok' : 'idle'} mono>{id}</Node>
          ))}
          {PARTS.map((id) => (
            <Node key={id} x={at(2, id).x} y={at(2, id).y} w={colW} h={nodeH} tone={lit(id, 2) ? 'on' : touched(id, 2) ? 'ok' : 'idle'}>{id}</Node>
          ))}
        </View>
      </View>
    </ZoomView>
    </View>
  );
};

const mono = Platform.select({ web: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace', default: 'monospace' });

const Node = ({ x, y, w, h, tone, mono: isMono, children }: { x: number; y: number; w: number; h: number; tone: 'idle' | 'on' | 'ok' | 'bad'; mono?: boolean; children: string }) => {
  const { theme, C } = useSite();
  const color = tone === 'on' ? C.accent : tone === 'ok' ? C.ok : tone === 'bad' ? C.bad : C.border;
  return (
    <View
      style={{
        position: 'absolute', left: x, top: y, width: w, height: h, justifyContent: 'center',
        paddingHorizontal: theme.ui.space.inline, borderRadius: theme.shape.field,
        borderWidth: theme.system.border.width * (tone === 'on' ? 2 : 1), borderColor: color,
        backgroundColor: tone === 'on' ? C.panelAlt : C.panel,
      }}
    >
      <Text numberOfLines={1} style={{ color: tone === 'idle' ? C.muted : C.text, fontSize: theme.type.micro.fontSize, fontFamily: isMono ? mono : theme.type.micro.fontFamily, fontWeight: tone === 'on' ? theme.ui.weight.bold : theme.ui.weight.regular }}>
        {children}
      </Text>
    </View>
  );
};

/** One line per rule: what was wrong and the value the engine put in its place. */
const Log = ({ t, spec, current, fixed }: { t: Theme; spec: AppSpec; current: number; fixed: ReadonlySet<FixId> }) => {
  const { theme, C } = useSite();
  const sp = theme.ui.space;
  return (
    <View style={{ gap: sp.tight }}>
      {FIXES.map((f, i) => {
        const done = fixed.has(f.id);
        return (
          <View key={f.id} style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: sp.inline, opacity: done || i === current ? 1 : 0.75 }}>
            <T role="caption" bold color={done ? C.ok : i === current ? C.accent : C.bad}>{done ? '✓' : '✕'}</T>
            <T role="caption" style={{ flexShrink: 1 }}>{f.title}</T>
            <T role="caption" mono muted>{done ? `${f.before} → ${f.after(t, spec)}` : f.before}</T>
          </View>
        );
      })}
    </View>
  );
};

/* ---------------------------- the broken app ---------------------------- */

/** The design check would flag this screen; it is broken on purpose. */
const IGNORE = { dataSet: { designIgnore: '*', designReason: 'A deliberately broken screen that shows what the rules catch' } };

const FACES: Readonly<Record<keyof Theme['type'], string>> = {
  display: B.serif, title: B.serif, number: B.serif, stat: B.serif,
  body: B.typewriter, headline: B.typewriter, caption: B.typewriter,
  label: B.comic, micro: B.comic,
};
/** Broken line height: barely taller than the text. */
const CRAMPED = 1.05;
const MUTED_ROLES: ReadonlySet<string> = new Set(['label', 'caption', 'micro']);

/**
 * The generated theme with every rule not yet fixed broken again. With all
 * seven fixed it is the generated theme itself, so the screen ends identical
 * to the hero's.
 */
const breakTheme = (t: Theme, fixed: ReadonlySet<FixId>): Theme => {
  if (fixed.size === FIXES.length) return t;
  const has = (id: FixId) => fixed.has(id);
  const colors = {
    ...t.colors,
    ...(has('contrast') ? {} : { bg: B.bg, surface: B.surface, surfaceSunken: B.surfaceAlt, onSurface: B.text, onSurfaceMuted: B.muted }),
    ...(has('accent-budget') ? {} : { brand: B.accent.button, brandContainer: B.accent.chip, brandText: B.accent.progress, onBrand: B.onAccent, success: B.accent.switch, outline: B.border }),
  } as Theme['colors'];
  const type = Object.fromEntries(
    (Object.entries(t.type) as [keyof Theme['type'], TextStyle][]).map(([role, st]) => [
      role,
      {
        ...st,
        color: MUTED_ROLES.has(role) ? colors.onSurfaceMuted : colors.onSurface,
        ...(has('tiny-text') ? {} : { fontSize: B.size[role], lineHeight: Math.round(B.size[role] * CRAMPED) }),
        ...(has('font-families') || Platform.OS !== 'web' ? {} : { fontFamily: FACES[role] }),
      },
    ]),
  ) as Theme['type'];
  const ui = {
    ...t.ui,
    ...(has('tap-target') ? {} : { hit: B.hit.button }),
    ...(has('grid-4pt') ? {} : { space: B.space }),
  };
  const size = has('tap-target') ? t.system.size : { ...t.system.size, touch: B.hit.button, button: B.hit.button, chip: B.hit.chip, row: B.hit.row, row2: B.hit.row, input: B.hit.input };
  const shape = has('nested-radius') ? t.shape : { ...t.shape, ...B.radius };
  const surface = (level: 0 | 1 | 2 | 3 = 1) => ({
    ...t.surface(level),
    backgroundColor: level > 1 ? colors.surfaceSunken : colors.surface,
    ...(has('accent-budget') ? {} : { borderWidth: B.borderWidth, borderColor: B.border }),
  });
  return { ...t, colors, type, ui, shape, surface, system: { ...t.system, colors, size } };
};

/** The hero's own screen, drawn through a theme that is broken until each rule is fixed. */
const BrokenApp = ({ spec, fixed, width }: { spec: AppSpec; fixed: ReadonlySet<FixId>; width: number }) => {
  const adjust = useCallback((t: Theme) => breakTheme(t, fixed), [fixed]);
  return (
    <View {...IGNORE}>
      <Themed spec={spec} width={width} adjust={adjust}>
        <MiniApp />
      </Themed>
    </View>
  );
};
