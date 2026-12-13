import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Platform, Pressable, ScrollView, Text, View, type TextStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Inbox, ShoppingCart } from 'lucide-react-native';
import { fitnessCatalog } from '../domain/fitness/catalog';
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

/**
 * Before and after: a hand-made screen that breaks seven design rules, and the
 * network that repairs it. Press Fix it and each broken rule lights up, moves
 * its tokens, the tokens reach the components that read them, and the screen
 * is redrawn with the generated value. Same brand as the page around it.
 */

type FixId = 'contrast' | 'tiny-text' | 'font-families' | 'tap-target' | 'accent-budget' | 'grid-4pt' | 'nested-radius';
type Fix = { id: FixId; title: string; tokens: readonly string[]; parts: readonly string[]; before: string; after: (t: Theme, spec: AppSpec) => string };

const ratio = (a: string, b: string) => `${contrastRatio(a as `#${string}`, b as `#${string}`).toFixed(1)}:1`;
const px = (n: number | undefined) => `${Math.round(n ?? 0)}`;

const FIXES: readonly Fix[] = [
  { id: 'contrast', title: 'Text too faint to read', tokens: ['colors.text', 'colors.bg'], parts: ['Text', 'Card', 'List row'], before: ratio(B.text, B.bg), after: (t) => ratio(t.colors.text, t.colors.bg) },
  { id: 'tiny-text', title: 'Text under 12 px', tokens: ['type.scale'], parts: ['Text', 'Button', 'List row'], before: '8 to 23 px, 5 sizes', after: (t) => `${px(t.type.caption.fontSize)} to ${px(t.type.number.fontSize)} px, one scale` },
  { id: 'font-families', title: 'Three typefaces', tokens: ['type.faces'], parts: ['Text', 'Button'], before: '3 faces', after: (_t, s) => findFont(fitnessCatalog, s.tokens.font)?.label ?? 'one pairing' },
  { id: 'tap-target', title: 'Tap targets too small', tokens: ['ui.hit'], parts: ['Button', 'Chip', 'Switch', 'List row'], before: '12 to 26 px', after: (t) => `${px(t.ui.hit)} px or more` },
  { id: 'accent-budget', title: 'Five accent colours', tokens: ['colors.accent'], parts: ['Button', 'Chip', 'Switch', 'Progress'], before: '5 accents', after: (t) => `1 accent ${t.colors.accent}` },
  { id: 'grid-4pt', title: 'Spacing off the grid', tokens: ['ui.space'], parts: ['Card', 'List row'], before: '1, 3, 9, 13, 17, 22', after: (t) => [...new Set([t.ui.space.tight, t.ui.space.inline, t.ui.space.stack, t.ui.space.inset, t.ui.space.gutter].map(px))].join(', ') },
  { id: 'nested-radius', title: 'Corners that do not match', tokens: ['shape'], parts: ['Card', 'Chip', 'Button'], before: '0, 3, 14, 22', after: (t) => { const r = [...new Set([t.shape.surface, t.shape.chip, t.shape.button].map(px))]; return r.length === 1 ? `${r[0]} everywhere` : r.join(', '); } },
];

const TOKENS = [...new Set(FIXES.flatMap((f) => f.tokens))];
const PARTS = [...new Set(FIXES.flatMap((f) => f.parts))];
/** Links per fix: the rule lights, then its tokens, then its components, then the screen is redrawn. */
const STAGES = 4;
const STEP_MS = 240;
const DONE = FIXES.length * STAGES;
/** The phone's width and the narrowest the network gets, in body-text lines. */
const PHONE_EMS = 21;
const ROW_EMS = 52;
const NET_EMS = 30;

/** The theme the page's own brand generates, for an app (not the web page). */
const useAppTheme = (given: AppSpec): Theme => {
  const platform = usePreviewPlatform();
  const reduceMotion = useReduceMotion();
  const spec = useMemo(() => specFor(given, platform), [given, platform]);
  const theme = useMemo(() => themeFrom(personalise(spec, { reduceMotion }), fitnessCatalog), [spec, reduceMotion]);
  const pairing = findFont(fitnessCatalog, spec.tokens.font);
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
        <BrokenApp t={app} fixed={fixed} width={em * PHONE_EMS} />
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
  const colW = (width - gap * 2) / 3;
  const tallest = Math.max(...COLS.map((c) => c.ids.length));
  const height = tallest * row;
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
    <ScrollView horizontal onLayout={(e) => setW(e.nativeEvent.layout.width)} contentContainerStyle={{ paddingBottom: sp.tight }}>
      <View style={{ width, gap: sp.inline }}>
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
                  stroke={e.on ? C.accent : e.done ? C.ok : C.border}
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
    </ScrollView>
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

type Role = 'label' | 'number' | 'headline' | 'caption' | 'button';
const THEME_ROLE: Readonly<Record<Role, keyof Theme['type']>> = { label: 'label', number: 'number', headline: 'headline', caption: 'caption', button: 'label' };
/** The design check would flag this screen; it is broken on purpose. */
const IGNORE = { dataSet: { designIgnore: '*', designReason: 'A deliberately broken screen that shows what the rules catch', designScope: 'preview' } };

/**
 * The same small todo screen as the hero, drawn by hand. Each value is the
 * broken one until its rule is fixed, then the theme's.
 */
const BrokenApp = ({ t, fixed, width }: { t: Theme; fixed: ReadonlySet<FixId>; width: number }) => {
  const [on, setOn] = useState(true);
  const [chip, setChip] = useState('Work');
  const has = (id: FixId) => fixed.has(id);
  const contrast = has('contrast');
  const accents = has('accent-budget');
  const grid = has('grid-4pt');
  const round = has('nested-radius');
  const big = has('tap-target');

  const bg = contrast ? t.colors.bg : B.bg;
  const surface = contrast ? t.colors.surface : B.surface;
  const ink = contrast ? t.colors.text : B.text;
  const muted = contrast ? t.colors.textMuted : B.muted;
  const accent = (k: keyof typeof B.accent) => (accents ? t.colors.accent : B.accent[k]);
  const onAccent = accents ? t.colors.onAccent : B.onAccent;
  const line = accents ? t.colors.border : B.border;
  const lineW = accents ? t.system.border.width : B.borderWidth;

  const text = (role: Role, color: string = ink): TextStyle => {
    const r = t.type[THEME_ROLE[role]];
    return {
      color,
      fontSize: has('tiny-text') ? r.fontSize : B.size[role],
      lineHeight: has('tiny-text') ? r.lineHeight : undefined,
      fontFamily: has('font-families') ? r.fontFamily : Platform.select({ web: B.family[role], default: undefined }),
      fontWeight: has('font-families') ? r.fontWeight : B.weight[role],
    };
  };

  const card = { backgroundColor: surface, borderWidth: lineW, borderColor: line, borderRadius: round ? t.shape.surface : B.radius.card, padding: grid ? t.ui.space.inset : B.space.card };
  const rowH = big ? t.ui.hit : B.hit.row;

  return (
    <View {...IGNORE} style={{ width, maxWidth: '100%', backgroundColor: bg, borderRadius: t.shape.surface, overflow: 'hidden', padding: grid ? t.ui.space.gutter : B.space.page, gap: grid ? t.ui.space.stack : B.space.between }}>
      <View style={[card, { gap: grid ? t.ui.space.inline : B.space.gap }]}>
        <Text style={text('label', muted)}>Today</Text>
        <Text style={text('number')}>4 of 5 done</Text>
        <View style={{ height: t.ui.track.thin, borderRadius: round ? t.ui.track.thin : 0, backgroundColor: contrast ? t.colors.surfaceAlt : B.surface }}>
          <View style={{ width: '80%', height: '100%', borderRadius: round ? t.ui.track.thin : 0, backgroundColor: accent('progress') }} />
        </View>
      </View>

      <View style={{ flexDirection: 'row', gap: grid ? t.ui.space.inline : B.space.gap }}>
        {['Work', 'Home'].map((x) => {
          const sel = chip === x;
          return (
            <Text
              key={x}
              accessibilityRole="button"
              onPress={() => setChip(x)}
              style={[
                text('caption', sel ? onAccent : ink),
                {
                  minHeight: big ? t.ui.hit : B.hit.chip, lineHeight: big ? t.ui.hit : B.hit.chip, paddingHorizontal: grid ? t.ui.space.stack : B.space.card,
                  borderRadius: round ? t.shape.chip : B.radius.chip, borderWidth: lineW, borderColor: sel ? accent('chip') : line,
                  backgroundColor: sel ? accent('chip') : surface, overflow: 'hidden',
                },
              ]}
            >
              {x}
            </Text>
          );
        })}
      </View>

      <View style={[card, { padding: 0, borderRadius: round ? t.shape.surface : B.radius.list, overflow: 'hidden' }]}>
        <ListLine icon={Inbox} title="Inbox" sub="3 tasks" h={rowH} pad={grid ? t.ui.space.inset : B.space.row} gap={grid ? t.ui.space.stack : B.space.gap} ink={ink} muted={muted} text={text} />
        <View style={{ height: lineW, backgroundColor: line }} />
        <ListLine
          icon={ShoppingCart} title="Groceries" sub="1 due today" h={rowH} pad={grid ? t.ui.space.inset : B.space.cardAlt} gap={grid ? t.ui.space.stack : B.space.card} ink={ink} muted={muted} text={text}
          trailing={<Text style={[text('caption', onAccent), { backgroundColor: accent('badge'), minWidth: t.ui.dot * 3, textAlign: 'center', borderRadius: round ? t.shape.badge : 0, overflow: 'hidden' }]}>1</Text>}
        />
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: rowH }}>
        <Text style={text('headline')}>Reminders</Text>
        <Pressable
          accessibilityRole="switch"
          accessibilityState={{ checked: on }}
          onPress={() => setOn((v) => !v)}
          style={{
            width: big ? t.ui.hit * 1.2 : B.hit.switchW, height: big ? t.ui.hit * 0.7 : B.hit.switchH, padding: big ? t.ui.space.hairline * 2 : 0,
            borderRadius: round ? t.ui.hit : 0, backgroundColor: on ? accent('switch') : muted, alignItems: on ? 'flex-end' : 'flex-start', justifyContent: 'center',
          }}
        >
          <View style={{ height: '100%', aspectRatio: 1, borderRadius: round ? t.ui.hit : 0, backgroundColor: contrast ? t.colors.surface : B.onAccent }} />
        </Pressable>
      </View>

      <Text
        accessibilityRole="button"
        style={[
          text('button', onAccent),
          {
            minHeight: big ? t.ui.hit : B.hit.button, lineHeight: big ? t.ui.hit : B.hit.button, textAlign: 'center',
            borderRadius: round ? t.shape.button : B.radius.button, backgroundColor: accent('button'), overflow: 'hidden',
          },
        ]}
      >
        Add a task
      </Text>
    </View>
  );
};

const ListLine = ({ icon: I, title, sub, h, pad, gap, ink, muted, text, trailing }: {
  icon: typeof Inbox; title: string; sub: string; h: number; pad: number; gap: number; ink: string; muted: string;
  text: (role: Role, color?: string) => TextStyle; trailing?: ReactNode;
}) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: h, paddingHorizontal: pad, paddingVertical: pad / 2, gap }}>
    <I color={ink} size={h * 0.55} />
    <View style={{ flex: 1 }}>
      <Text style={text('headline')}>{title}</Text>
      <Text style={text('caption', muted)}>{sub}</Text>
    </View>
    {trailing}
  </View>
);
