import { useEffect, useMemo, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View, type ImageSourcePropType } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { ComponentPreview, hasPreview } from '../archetypes/previews';
import { fitnessCatalog } from '../domain/fitness/catalog';
import { findFont } from '../engine/catalog';
import { canaliseGenome, COMPONENTS, completeGenome } from '../engine/components';
import type { AppSpec } from '../engine/spec';
import { FONT_OPTIONS, flattenTokens, KNOB_OPTIONS, KNOBS, knobValue, PROPORTION_STEPS, systemOf, withKnobs, type Change, type Knob, type TokenValue } from '../library/engine';
import { buildTokenMap, chainOf, COLUMNS, downstream, ids, tokenGroup, upstream, type Column, type MapNode } from '../library/graph';
import { Themed } from './Themed';
import { PLATFORM_LABEL, type DesignPlatform } from '../engine/platform';
import { Pill, usePageWidth, usePreviewPlatformSwitch, useSiteSheet, type SiteColors } from './chrome';
import { specFor } from '../engine/platform-spec';
import { Swatch } from '../archetypes/ui/kit';
import { Sheet } from '../archetypes/ui/controls';
import { ZoomView } from '../archetypes/ui/zoom';
import type { Theme } from '../runtime/theme';
import { EXAMPLES } from './examples';
import { rulesOfNode, type AttachedRule } from '../library/rules';

/**
 * The token map of one app: every input, the token groups they move, and the
 * components that read them, connected. Pick a new value for an input and the
 * change plays down the chain link by link (the app above updates too); hover
 * any block to light what it is made from and what it feeds, and to see the
 * components it reaches rendered in this app's theme.
 */

const mono = Platform.select({ web: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace', default: 'monospace' });

/** Column widths in body-text lines (em), so the longest label fits at the page's type size. */
const COL_EMS: Readonly<Record<Column, number>> = { input: 8, token: 14, atom: 12, molecule: 12, organism: 12 };
/** The diagram's sizes, from the page's tokens: every block is a full tap target (ui.hit). */
const dimsOf = (t: Theme) => {
  const em = t.type.body.fontSize ?? 0;
  const col = Object.fromEntries(Object.entries(COL_EMS).map(([k, v]) => [k, Math.round(v * em)])) as Record<Column, number>;
  return { node: t.ui.hit, row: t.ui.hit + t.ui.space.tight, col, gap: t.ui.space.section * 2 };
};
/** Time between two links of the chain when a change plays. */
const WAVE_STEP_MS = 260;
const CHANGES_SHOWN = 14;
const PREVIEWS_SHOWN = 2;

const COLUMN_TITLE: Readonly<Record<Column, string>> = { input: 'Inputs', token: 'Tokens', atom: 'Atoms', molecule: 'Molecules', organism: 'Organisms' };
const KNOB_LABEL: Readonly<Record<Knob, string>> = {
  platform: 'Platform',
  primary: 'Brand colour',
  secondary: 'Second colour',
  contrast: 'Contrast',
  minText: 'Smallest text',
  direction: 'Direction',
  scheme: 'Light / dark',
  font: 'Type pairing',
  density: 'Density',
  shape: 'Shape',
  elevation: 'Depth',
  typeRatio: 'Type scale',
  motion: 'Motion',
  proportion: 'Spacing scale',
};
/** Brand colours to try: the example brands' own. */
const COLOURS = EXAMPLES.map((e) => e.brand.primary);
const optionsOf = (k: Knob): readonly (string | number)[] => (k === 'font' ? FONT_OPTIONS : k === 'proportion' ? PROPORTION_STEPS : k === 'primary' || k === 'secondary' ? COLOURS : KNOB_OPTIONS[k]);
const currentOf = knobValue;
const optionLabel = (k: Knob, o: string | number) =>
  k === 'font' ? findFont(fitnessCatalog, String(o))?.label ?? String(o) : k === 'platform' ? PLATFORM_LABEL[o as DesignPlatform] ?? String(o) : String(o);

const isHex = (v: TokenValue) => typeof v === 'string' && /^#[0-9a-f]{6,8}$/i.test(v);
const Val = ({ v }: { v: TokenValue }) => {
  const { C, theme, s } = useSiteSheet(sheet);
  const sp = theme.ui.space;
  return (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: sp.tight }}>
    {isHex(v) ? <Swatch color={String(v)} /> : null}
    <Text style={s.mono}>{String(v)}</Text>
  </View>
  );
};


type Placed = MapNode & { x: number; y: number; w: number };

export const Network = ({ spec, onChange, logo, used }: {
  spec: AppSpec;
  onChange: (next: AppSpec) => void;
  logo?: ImageSourcePropType;
  /** The components the app really uses (ids); the network shows only these. All when left out. */
  used?: readonly string[];
}) => {
  const { C, theme, s } = useSiteSheet(sheet);
  const sp = theme.ui.space;
  const preview = usePreviewPlatformSwitch();
  // The spec as the previews draw it: for the platform the site's switch shows.
  const drawn = useMemo(() => specFor(spec, preview.os), [spec, preview.os]);
  const map = useMemo(() => buildTokenMap(drawn), [drawn]);
  const { measure } = usePageWidth();
  const { node: NODE_H, row: ROW, col: COL_W, gap: GAP } = useMemo(() => dimsOf(theme), [theme]);
  const [knob, setKnob] = useState<Knob>('platform');
  const [hover, setHover] = useState<string | null>(null);
  const [pinned, setPinned] = useState<string | null>(null);
  const [run, setRun] = useState<{ before: AppSpec; label: string; changes: Change[]; step: Map<string, number> } | null>(null);
  const [tick, setTick] = useState(0);

  // Play the change: one link of the chain per step.
  const last = run ? Math.max(...run.step.values()) : 0;
  useEffect(() => {
    if (!run || tick >= last) return;
    const t = setTimeout(() => setTick((n) => n + 1), WAVE_STEP_MS);
    return () => clearTimeout(t);
  }, [run, tick, last]);

  const apply = (o: string | number) => {
    // The platform is also the site's preview switch: the app above is drawn for it too.
    if (knob === 'platform') preview.setOs(o as DesignPlatform);
    const chain = chainOf(map, drawn, knob, o);
    const moved = withKnobs(drawn, { [knob]: o });
    const next = { ...moved, components: canaliseGenome(spec.components ?? {}, moved.tokens) };
    setRun({ before: spec, label: `${KNOB_LABEL[knob]} → ${optionLabel(knob, o)}`, changes: chain.changes, step: chain.step });
    setTick(0);
    onChange(next);
  };

  // Only what is active: the chosen input, the tokens it moves that the app's own
  // components read, and those components. Parts the app never uses stay hidden.
  const inApp = useMemo(() => new Set((used ?? COMPONENTS.map((c) => c.id)).map((c) => ids.component(c))), [used]);
  const shown = useMemo(() => {
    const input = ids.input(knob);
    const moved = new Set(map.edges.filter((e) => e.from === input).map((e) => e.to));
    const reads = map.edges.filter((e) => moved.has(e.from) && inApp.has(e.to));
    // A platform also reaches components directly (their native variants), not only through tokens.
    const direct = [...moved].filter((id) => inApp.has(id));
    return new Set([input, ...direct, ...reads.map((e) => e.from), ...reads.map((e) => e.to)]);
  }, [map, knob, inApp]);

  // Layout: one column per level, each centred on the tallest.
  const placed = useMemo(() => {
    const out = new Map<string, Placed>();
    const cols = new Map<Column, Lane>();
    const visible = map.nodes.filter((n) => shown.has(n.id));
    const tallest = Math.max(1, ...COLUMNS.map((c) => visible.filter((n) => n.column === c).length));
    let x = 0;
    for (const col of COLUMNS) {
      const nodes = visible.filter((n) => n.column === col);
      const top = ((tallest - nodes.length) * ROW) / 2;
      nodes.forEach((n, i) => out.set(n.id, { ...n, x, y: top + i * ROW, w: COL_W[col] }));
      cols.set(col, { x, w: COL_W[col], top, count: nodes.length });
      x += COL_W[col] + GAP;
    }
    return { nodes: out, cols, width: x - GAP, height: tallest * ROW };
  }, [map, shown, ROW, COL_W, GAP]);

  const lens = hover ?? pinned;
  const focus = useMemo(() => (lens ? new Set([...upstream(map, [lens]), ...downstream(map, [lens])]) : null), [map, lens]);
  const litByRun = (id: string) => !!run && (run.step.get(id) ?? Infinity) <= tick;
  const on = (id: string) => (focus ? focus.has(id) : run ? litByRun(id) : true);

  const flat = useMemo(() => flattenTokens(systemOf(drawn)), [drawn]);
  const reached = run ? [...run.step.keys()].filter((k) => inApp.has(k)).length : 0;
  const groupsMoved = run ? new Set(run.changes.map((c) => tokenGroup(c.path))).size : 0;
  // Hover shows a small panel beside the block (pointer only); a pinned block opens a sheet.
  const hoverOnly = hover && hover !== pinned ? placed.nodes.get(hover) : undefined;
  const pinnedNode = pinned ? placed.nodes.get(pinned) : undefined;
  const panelW = (theme.type.body.fontSize ?? 0) * INSPECT_EMS;
  const titleH = (theme.type.micro.lineHeight ?? theme.type.micro.fontSize ?? 0) + sp.inline;

  return (
    <View style={{ gap: sp.inset }}>
      <View style={s.toolbar}>
        <Text style={s.label}>Change one input</Text>
        <View style={s.row}>{KNOBS.map((k) => <Pill key={k} label={KNOB_LABEL[k]} active={k === knob} onPress={() => { setKnob(k); setRun(null); setPinned(null); }} />)}</View>
        <View style={s.row}>
          {optionsOf(knob).map((o) =>
            knob === 'primary' || knob === 'secondary' ? (
              <Pressable key={String(o)} onPress={() => apply(o)} accessibilityRole="button" accessibilityLabel={`Brand colour ${o}`} style={[s.dot, { backgroundColor: String(o) }, currentOf(drawn, knob) === o && s.dotOn]} />
            ) : (
              <Pill key={String(o)} label={optionLabel(knob, o)} active={currentOf(drawn, knob) === o} onPress={() => apply(o)} />
            ),
          )}
        </View>
        {run ? (
          <View style={{ gap: sp.inline }}>
            <Text style={s.summary}>
              {run.changes.length === 0
                ? `${run.label}: already this value, nothing moves.`
                : `${run.label}: ${run.changes.length} token values in ${groupsMoved} groups changed, reaching ${reached} of the ${inApp.size} components this app uses.`}
            </Text>
            <View style={{ gap: theme.ui.space.hairline, maxWidth: measure }}>
              {run.changes.slice(0, CHANGES_SHOWN).map((ch) => (
                <View key={ch.path} style={{ flexDirection: 'row', gap: sp.inline, alignItems: 'center' }}>
                  <Text style={[s.mono, { color: C.muted, flex: 1 }]} numberOfLines={1}>{ch.path}</Text>
                  <Val v={ch.before} />
                  <Text style={s.mono}>→</Text>
                  <Val v={ch.after} />
                </View>
              ))}
              {run.changes.length > CHANGES_SHOWN ? <Text style={[s.mono, { color: C.faint }]}>{`…and ${run.changes.length - CHANGES_SHOWN} more: hover a token to see its own`}</Text> : null}
            </View>
          </View>
        ) : (
          <Text style={s.hint}>{`Showing what ${KNOB_LABEL[knob]} reaches: ${[...shown].filter((k) => k.startsWith('tk:')).length} token groups and ${[...shown].filter((k) => k.startsWith('c:')).length} of the ${inApp.size} components this app uses.`} Pick a value: the change plays through the network link by link and the app updates. Hover a block to see what it is made from, what it feeds and the components it reaches; click it to pin it and see every rule attached.</Text>
        )}
      </View>

      {/* The whole network fits the width; pinch, double-tap or the buttons zoom in (rule pan-zoom). */}
      <ZoomView width={placed.width} height={placed.height + titleH} label="the design network">
        <View style={{ width: placed.width, height: placed.height + titleH }}>
          <View style={{ flexDirection: 'row', paddingBottom: theme.ui.space.inline }}>
            {COLUMNS.map((c) => (
              <Text key={c} style={[s.colTitle, { width: COL_W[c], marginRight: GAP }]}>{COLUMN_TITLE[c]}</Text>
            ))}
          </View>
          <View style={{ position: 'relative', height: placed.height }}>
            <Svg width={placed.width} height={placed.height} style={{ position: 'absolute', left: 0, top: 0 }} pointerEvents="none">
              {map.edges.map((e) => {
                const a = placed.nodes.get(e.from);
                const b = placed.nodes.get(e.to);
                if (!a || !b) return null;
                const lit = on(e.from) && on(e.to) && (focus !== null || run !== null);
                return (
                  <Path
                    key={`${e.from}>${e.to}`}
                    d={edgePath(a, b, placed.cols, { node: NODE_H, row: ROW, gap: GAP, height: placed.height })}
                    stroke={lit ? (focus ? C.accent : C.ok) : C.border}
                    strokeOpacity={lit ? 0.9 : focus || run ? 0.25 : 0.6}
                    strokeWidth={lit ? 1.5 : 1}
                    fill="none"
                  />
                );
              })}
            </Svg>
            {[...placed.nodes.values()].map((n) => {
              const active = on(n.id);
              const moved = !!run && !focus && litByRun(n.id);
              return (
                <Pressable
                  key={n.id}
                  onHoverIn={() => setHover(n.id)}
                  onHoverOut={() => setHover((h) => (h === n.id ? null : h))}
                  onPress={() => setPinned((p) => (p === n.id ? null : n.id))}
                  accessibilityRole="button"
                  accessibilityLabel={`${COLUMN_TITLE[n.column]}: ${n.label}`}
                  style={[
                    s.node,
                    { left: n.x, top: n.y, width: n.w, opacity: active ? 1 : 0.3 },
                    moved && { borderColor: C.ok, backgroundColor: C.panelAlt },
                    lens === n.id && { borderColor: C.accent, backgroundColor: C.panelAlt },
                  ]}
                >
                  <Text style={[s.nodeText, n.column === 'token' && { fontFamily: mono }]} numberOfLines={1}>{n.column === 'input' ? KNOB_LABEL[n.label as Knob] : n.label}</Text>
                </Pressable>
              );
            })}
            {hoverOnly ? (
              <Inspect
                node={hoverOnly}
                // Beside the block, on whichever side has room: never over the column it belongs to.
                left={hoverOnly.x + hoverOnly.w + sp.inset + panelW <= placed.width ? hoverOnly.x + hoverOnly.w + sp.inset : Math.max(0, hoverOnly.x - sp.inset - panelW)}
                top={Math.max(0, Math.min(hoverOnly.y - theme.ui.hit, placed.height - panelW))}
                spec={spec}
                flat={flat}
                changes={run?.changes ?? []}
                map={map}
                logo={logo}
                pinned={false}
              />
            ) : null}
          </View>
        </View>
      </ZoomView>
      {/* A pinned block opens in the library's sheet: it scrolls on its own and is never cut off by the graph. */}
      <Sheet visible={pinnedNode !== undefined} title={pinnedNode ? titleOf(pinnedNode) : ''} onClose={() => setPinned(null)}>
        {pinnedNode ? <Inspect node={pinnedNode} spec={spec} flat={flat} changes={run?.changes ?? []} map={map} logo={logo} pinned /> : null}
      </Sheet>
    </View>
  );
};

/** Where a column sits and how its blocks stack, for routing lines past it. */
type Lane = { x: number; w: number; top: number; count: number };

/**
 * One edge as an SVG path. A line never runs under a block (rule connector-hidden):
 * between neighbouring columns it is one curve through the open space; when it skips
 * columns it crosses each one through the gap between two blocks nearest its course
 * (a waypoint per column, as in layered graph drawing), so no link is hidden.
 * Uses-edges within one column bend around the column's right side.
 */
const edgePath = (a: Placed, b: Placed, cols: ReadonlyMap<Column, Lane>, dims: { node: number; row: number; gap: number; height: number }): string => {
  const x1 = a.x + a.w;
  const y1 = a.y + dims.node / 2;
  const y2 = b.y + dims.node / 2;
  if (a.column === b.column) {
    const bend = x1 + dims.gap / 2;
    return `M${x1},${y1} C${bend},${y1} ${bend},${y2} ${b.x + b.w},${y2}`;
  }
  const from = COLUMNS.indexOf(a.column);
  const to = COLUMNS.indexOf(b.column);
  // A link pointing back (a later column to an earlier one) is the same line drawn from its left end.
  if (to < from) return edgePath(b, a, cols, dims);
  const x2 = b.x;
  let d = `M${x1},${y1}`;
  let px = x1;
  let py = y1;
  for (let k = from + 1; k < to; k++) {
    const col = COLUMNS[k];
    const lane = col ? cols.get(col) : undefined;
    if (!lane) continue;
    // Where the straight course would cross this column, then the nearest gap between its blocks.
    const want = y1 + ((y2 - y1) * (lane.x - x1)) / Math.max(1, x2 - x1);
    const half = (dims.row - dims.node) / 2;
    const gaps = Array.from({ length: lane.count + 1 }, (_, i) => Math.min(dims.height, Math.max(0, lane.top + i * dims.row - half)));
    const gy = gaps.reduce((best, g) => (Math.abs(g - want) < Math.abs(best - want) ? g : best), lane.count === 0 ? want : Math.max(0, lane.top - half));
    const mid = (px + lane.x) / 2;
    d += ` C${mid},${py} ${mid},${gy} ${lane.x},${gy} L${lane.x + lane.w},${gy}`;
    px = lane.x + lane.w;
    py = gy;
  }
  const mid = (px + x2) / 2;
  return `${d} C${mid},${py} ${mid},${y2} ${x2},${y2}`;
};

/** The hover panel's width, in body-text ems. */
const INSPECT_EMS = 20;

const titleOf = (node: Placed) => (node.column === 'input' ? KNOB_LABEL[node.label as Knob] : node.label);

/** The panel next to a hovered block: its values, and the components it reaches rendered in this app's theme. */
const Inspect = ({ node, left, top, spec, flat, changes, map, logo, pinned }: {
  node: Placed;
  /** Where the hover panel sits; a pinned one fills the sheet it opens in. */
  left?: number;
  top?: number;
  spec: AppSpec;
  flat: Record<string, TokenValue>;
  changes: Change[];
  map: ReturnType<typeof buildTokenMap>;
  logo?: ImageSourcePropType;
  pinned: boolean;
}) => {
  const { C, theme, s } = useSiteSheet(sheet);
  const sp = theme.ui.space;
  const panelW = (theme.type.body.fontSize ?? 0) * INSPECT_EMS;
  const rules = useMemo(() => (pinned ? rulesOfNode(map, spec, node.id) : []), [pinned, map, spec, node.id]);
  const reach = [...downstream(map, [node.id])].filter((id) => id.startsWith('c:')).map((id) => id.slice(2));
  const direct = map.edges.filter((e) => e.from === node.id && e.to.startsWith('c:')).map((e) => e.to.slice(2));
  const previews = (node.id.startsWith('c:') ? [node.id.slice(2)] : direct.length > 0 ? direct : reach).filter(hasPreview).slice(0, PREVIEWS_SHOWN);
  const group = node.id.startsWith('tk:') ? node.id.slice(3) : null;
  const values = group ? Object.entries(flat).filter(([p]) => tokenGroup(p) === group) : [];
  const changed = new Map(changes.map((c) => [c.path, c]));
  const genes = node.id.startsWith('c:') ? completeGenome(spec.components, spec.tokens)[node.id.slice(2)] ?? {} : {};
  const made = [...upstream(map, [node.id])].filter((id) => id.startsWith('in:')).map((id) => KNOB_LABEL[id.slice(3) as Knob]);
  return (
    <View role={pinned ? undefined : 'tooltip'} style={pinned ? { gap: sp.inline } : [s.inspect, { left, top, width: panelW }]} pointerEvents={pinned ? 'auto' : 'none'}>
      {!pinned ? <Text style={s.inspectTitle}>{titleOf(node)}</Text> : null}
      {!pinned ? <Text style={[s.hint, { color: C.accent }]}>Click to pin and see its rules</Text> : null}
      <Text style={s.hint}>
        {node.column === 'input'
          ? `Reaches ${reach.length} components.`
          : `${made.length > 0 ? `Moved by ${made.join(', ')}. ` : 'Fixed: no input moves it; every library keeps this value. '}${node.column === 'token' ? `Read by ${direct.length} components, reaching ${reach.length}.` : `Feeds ${Math.max(0, reach.length - 1)} more.`}`}
      </Text>
      {values.slice(0, 10).map(([p, v]) => {
        const c = changed.get(p);
        return (
          <View key={p} style={{ flexDirection: 'row', gap: sp.inline, alignItems: 'center' }}>
            <Text style={[s.mono, { color: C.muted, flex: 1 }]} numberOfLines={1}>{p}</Text>
            {c ? <><Val v={c.before} /><Text style={s.mono}>→</Text></> : null}
            <Val v={v} />
          </View>
        );
      })}
      {Object.keys(genes).length > 0 ? <Text style={s.mono}>{Object.entries(genes).map(([g, v]) => `${g} ${v}`).join(' · ')}</Text> : null}
      {pinned ? <RuleList rules={rules} /> : null}
      {previews.map((id) => (
        <View key={id} style={{ gap: sp.tight }}>
          <Text style={[s.mono, { color: C.faint }]}>{COMPONENTS.find((c) => c.id === id)?.label}</Text>
          <Themed spec={spec} width={panelW - sp.stack * 2} logo={logo}>
            <ComponentPreview id={id} />
          </Themed>
        </View>
      ))}
    </View>
  );
};


const KIND_LABEL: Readonly<Record<AttachedRule['kind'], string>> = { design: 'Design', motion: 'Motion', proportion: 'Proportion', genome: 'Variants' };

/** The rules attached to the pinned element, own first, each with its source. */
const RuleList = ({ rules }: { rules: AttachedRule[] }) => {
  const { C, theme, s } = useSiteSheet(sheet);
  const sp = theme.ui.space;
  return (
  <View style={{ gap: sp.inline, borderTopWidth: theme.system.border.width, borderTopColor: C.border, paddingTop: sp.inline }}>
    <Text style={s.label}>{`Rules attached (${rules.length})`}</Text>
    {rules.length === 0 ? <Text style={s.hint}>No rule depends on this element.</Text> : null}
    {/* No inner scroller: the sheet around it scrolls (rule nested-scroll). */}
    <View>
      {rules.map((r) => (
        <View key={r.id} style={{ flexDirection: 'row', gap: sp.inline, paddingVertical: sp.tight }}>
          <Text style={{ color: r.message ? C.bad : C.ok, fontSize: theme.type.caption.fontSize }}>{r.message ? '✕' : '✓'}</Text>
          <View style={{ flex: 1 }}>
            <Text style={{ color: C.text, fontSize: theme.type.caption.fontSize }}>{r.title}</Text>
            <Text style={[s.mono, { color: C.faint }]}>{`${KIND_LABEL[r.kind]} · ${r.via === 'own' ? 'its own' : 'through a token'}${r.message ? ` · ${r.message}` : ''}`}</Text>
          </View>
        </View>
      ))}
    </View>
  </View>
  );
};

const sheet = (C: SiteColors, t: Theme) =>
  StyleSheet.create({
  toolbar: { backgroundColor: C.panel, borderRadius: t.shape.surface, borderWidth: t.system.border.width, borderColor: C.border, padding: t.ui.space.inset, gap: t.ui.space.stack },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: t.ui.space.inline },
  label: { color: C.faint, fontSize: t.type.micro.fontSize, fontWeight: t.ui.weight.bold, letterSpacing: t.type.label.letterSpacing, textTransform: 'uppercase' },
  summary: { color: C.text, fontSize: t.type.body.fontSize, fontWeight: t.ui.weight.bold },
  hint: { color: C.muted, fontSize: t.type.caption.fontSize },
  mono: { color: C.text, fontSize: t.type.micro.fontSize, fontFamily: mono },
  dot: { width: t.system.size.chip, height: t.system.size.chip, borderRadius: t.system.size.chip / 2, borderWidth: t.system.border.width * 2, borderColor: C.border },
  dotOn: { borderColor: C.text, borderWidth: t.system.border.width * 3 },
  colTitle: { color: C.faint, fontSize: t.type.micro.fontSize, fontWeight: t.ui.weight.bold, letterSpacing: t.type.label.letterSpacing, textTransform: 'uppercase' },
  node: { position: 'absolute', height: t.ui.hit, borderRadius: t.shape.field, borderWidth: t.system.border.width, borderColor: C.border, backgroundColor: C.panel, justifyContent: 'center', paddingHorizontal: t.ui.space.inline },
  nodeText: { color: C.text, fontSize: t.type.micro.fontSize },
  inspect: { position: 'absolute', backgroundColor: C.bg, borderRadius: t.shape.surface, borderWidth: t.system.border.width, borderColor: C.accent, padding: t.ui.space.stack, gap: t.ui.space.inline, zIndex: 10 },
  inspectTitle: { color: C.text, fontSize: t.type.body.fontSize, fontWeight: t.ui.weight.bold },
});
