import { useMemo, useState, type ReactNode } from 'react';
import { Linking, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { APPS, APP_IDS } from '../apps';
import { ComponentPreview } from '../archetypes/previews';
import { Txt } from '../archetypes/ui/primitives';
import { fitnessCatalog } from '../domain/fitness/catalog';
import { PROPORTIONS, measureProportions } from '../engine/anatomy';
import { CONTRAST_RULES, contrastRatio } from '../engine/color';
import { findFont } from '../engine/catalog';
import { COMPONENTS, componentCode, completeGenome, GENOME_RULES } from '../engine/components';
import { RULES, type DesignSystem } from '../engine/design-rules';
import { MOTION_RULES, type MotionRole } from '../engine/motion';
import type { AppSpec } from '../engine/spec';
import { AppContext } from '../runtime/app-context';
import { copyFor } from '../runtime/copy';
import { useFaces } from '../runtime/fonts';
import { ThemeProvider, themeFrom } from '../runtime/theme';
import {
  componentSheet,
  experiment,
  flattenTokens,
  FONT_OPTIONS,
  geneOptions,
  KNOB_OPTIONS,
  knobReach,
  libraryIssues,
  KNOBS,
  libraryDistance,
  PROPORTION_STEPS,
  shuffleLibrary,
  shuffleSet,
  systemOf,
  withKnobs,
  type Knob,
  type TokenValue,
} from './engine';

/**
 * The UI library: one design system you can shuffle, edit and take apart.
 * Every value on this page is derived; the page only shows what the engine
 * produced and lets you turn its inputs, swap a component's genes or switch
 * a rule off, then shows what moved. Chrome colours below are the page's own,
 * not part of any generated library.
 */

const SOURCE_URL = 'https://github.com/gymia-fit/appgenome';
const C = {
  bg: '#0b0d12',
  panel: '#131720',
  panelAlt: '#1a1f2a',
  border: '#252b38',
  text: '#eef1f6',
  muted: '#9aa3b2',
  faint: '#6b7383',
  accent: '#6aa6ff',
  ok: '#4cc38a',
  bad: '#ff6b6b',
};
const mono = Platform.select({ web: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace', default: 'monospace' });
const PREVIEW_WIDTH = 390;
const PRIMARY_SWATCHES = ['#e4572e', '#2563eb', '#0f8b8d', '#7c3aed', '#c9a227', '#e11d48', '#16a34a', '#1c1c1c', '#db2777', '#0891b2'] as const;

const KNOB_TEXT: Readonly<Record<Knob, { label: string; what: string }>> = {
  primary: { label: 'Brand colour', what: 'One colour in; the whole palette (surfaces, text, accent tints, success, danger) is derived to pass contrast.' },
  scheme: { label: 'Light or dark', what: 'Both palettes come from the same colour; every rule runs on both.' },
  font: { label: 'Type pairing', what: 'Display and body faces; headline sizes are fitted to the face’s measured width.' },
  density: { label: 'Density', what: 'Spacing ladder, control heights, rows; motion distances follow, so entrances and staggers change too.' },
  shape: { label: 'Shape', what: 'Corner scale and component shape family; round brands also get a softer spring and a deeper press.' },
  elevation: { label: 'Depth', what: 'Borders, tone or shadows; surfaces, fields and banners pick matching genes.' },
  typeRatio: { label: 'Type scale', what: 'The ratio between type levels; stat numbers keep at least twice their label.' },
  motion: { label: 'Motion', what: 'Tempo of every animation role; still cuts all movement (also what reduce motion does).' },
  proportion: { label: 'Spacing scale', what: 'Allometry: all gaps scaled together on the 4 pt grid; touch and text floors stay.' },
};

type Tab = 'components' | 'foundations' | 'rules' | 'experiment';

const initialSeed = (): number => {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return 1;
  const s = Number(new URLSearchParams(window.location.search).get('seed'));
  return Number.isFinite(s) && s > 0 ? Math.floor(s) : 1;
};

const setUrlSeed = (seed: number) => {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return;
  const u = new URL(window.location.href);
  u.searchParams.set('seed', String(seed));
  window.history.replaceState(null, '', u.toString());
};

const example = APPS[APP_IDS[0] ?? ''];

/** A generated library rendered as real components: theme + app context (logo and photo from an example gym). */
const Themed = ({ spec, children, width = PREVIEW_WIDTH }: { spec: AppSpec; children: ReactNode; width?: number }) => {
  const theme = useMemo(() => themeFrom(spec, fitnessCatalog), [spec]);
  const app = useMemo(() => ({ spec, copy: copyFor(spec.copy.tone, null), logo: example!.logo, photo: example!.photo }), [spec]);
  return (
    <AppContext.Provider value={app}>
      <ThemeProvider theme={theme}>
        <View style={{ width, maxWidth: '100%', backgroundColor: theme.colors.bg, padding: theme.ui.space.gutter, gap: theme.ui.space.stack, borderRadius: 16, overflow: 'hidden' }}>{children}</View>
      </ThemeProvider>
    </AppContext.Provider>
  );
};

/* ------------------------------ Small chrome ------------------------------ */

const T = ({ children, muted, faint, mono: m, size, bold, color, style }: { children: ReactNode; muted?: boolean; faint?: boolean; mono?: boolean; size?: number; bold?: boolean; color?: string; style?: object }) => (
  <Text style={[{ color: color ?? (faint ? C.faint : muted ? C.muted : C.text), fontSize: size ?? 14, lineHeight: (size ?? 14) * 1.45, fontWeight: bold ? '700' : '400', fontFamily: m ? mono : undefined }, style]}>{children}</Text>
);

const Pill = ({ label, active, onPress, warn }: { label: string; active?: boolean; onPress: () => void; warn?: string }) => (
  <Pressable
    onPress={onPress}
    accessibilityRole="button"
    accessibilityState={{ selected: !!active }}
    accessibilityLabel={warn ? `${label}, breaks ${warn}` : label}
    style={[s.pill, active ? s.pillOn : null, warn && !active ? s.pillWarn : null]}
  >
    <T size={12} color={active ? C.bg : warn ? C.bad : C.text} bold={active}>{label}</T>
  </Pressable>
);

const Box = ({ title, children, right }: { title: string; children: ReactNode; right?: ReactNode }) => (
  <View style={s.box}>
    <View style={s.boxHead}>
      <T size={11} faint bold style={{ letterSpacing: 1, textTransform: 'uppercase' }}>{title}</T>
      {right}
    </View>
    {children}
  </View>
);

const Swatch = ({ hex, size = 14 }: { hex: string; size?: number }) => <View style={{ width: size, height: size, borderRadius: 3, backgroundColor: hex, borderWidth: 1, borderColor: C.border }} />;

const isHex = (v: TokenValue) => typeof v === 'string' && /^#[0-9a-f]{6,8}$/i.test(v);
const Value = ({ v }: { v: TokenValue }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
    {isHex(v) ? <Swatch hex={String(v)} /> : null}
    <T mono size={12}>{String(v)}</T>
  </View>
);

/* ------------------------------ Inputs ------------------------------ */

const Inputs = ({ spec, onKnob, reach }: { spec: AppSpec; onKnob: (k: Knob, v: string | number) => void; reach: Record<Knob, string[]> }) => {
  const current = (k: Knob): string | number =>
    k === 'primary' ? spec.brand.primary : k === 'scheme' ? spec.brand.scheme : k === 'proportion' ? spec.tokens.proportion ?? 1 : spec.tokens[k];
  const options = (k: Knob): readonly (string | number)[] =>
    k === 'font' ? FONT_OPTIONS : k === 'proportion' ? PROPORTION_STEPS : k === 'primary' ? PRIMARY_SWATCHES : KNOB_OPTIONS[k];
  return (
    <View style={{ gap: 14 }}>
      {KNOBS.map((k) => (
        <View key={k} style={{ gap: 6 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <T bold size={13}>{KNOB_TEXT[k].label}</T>
            <T faint size={11}>{`reaches ${reach[k].length} of ${COMPONENTS.length}`}</T>
          </View>
          <T faint size={11}>{KNOB_TEXT[k].what}</T>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {k === 'primary'
              ? PRIMARY_SWATCHES.map((hex) => (
                  <Pressable key={hex} onPress={() => onKnob(k, hex)} accessibilityRole="button" accessibilityLabel={`Brand colour ${hex}`} style={[s.colorDot, { backgroundColor: hex }, current(k) === hex ? s.colorDotOn : null]} />
                ))
              : options(k).map((o) => (
                  <Pill key={String(o)} label={k === 'font' ? findFont(fitnessCatalog, String(o))?.label ?? String(o) : String(o)} active={current(k) === o} onPress={() => onKnob(k, o)} />
                ))}
          </View>
        </View>
      ))}
    </View>
  );
};

/* ------------------------------ Components ------------------------------ */

const ComponentPage = ({ spec, id, onGene, replay, onReplay, reach, disabled }: {
  spec: AppSpec;
  id: string;
  onGene: (gene: string, option: string) => void;
  replay: number;
  onReplay: () => void;
  reach: Record<Knob, string[]>;
  disabled: ReadonlySet<string>;
}) => {
  const sheet = componentSheet(spec, id);
  const genome = completeGenome(spec.components, spec.tokens);
  const usedBy = COMPONENTS.filter((c) => c.uses.includes(id)).map((c) => c.label);
  const knobs = KNOBS.filter((k) => reach[k].includes(id));
  const groups = new Map<string, [string, TokenValue][]>();
  for (const [path, v] of sheet.tokens) {
    const g = path.split('.').slice(0, path.startsWith('ui.') ? 2 : 1).join('.');
    groups.set(g, [...(groups.get(g) ?? []), [path, v]]);
  }
  return (
    <View style={{ gap: 16 }}>
      <View style={{ gap: 4 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' }}>
          <T size={24} bold>{sheet.def.label}</T>
          <T mono faint>{componentCode(genome, id)}</T>
          <T faint>{sheet.def.level}</T>
        </View>
        <T muted>
          {sheet.def.uses.length > 0 ? `Built from ${sheet.def.uses.join(', ')}. ` : ''}
          {usedBy.length > 0 ? `Used by ${usedBy.join(', ')}. ` : ''}
          {`Changes when you turn: ${knobs.map((k) => KNOB_TEXT[k].label.toLowerCase()).join(', ') || 'nothing but its genes'}.`}
        </T>
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16, alignItems: 'flex-start' }}>
        <View style={{ gap: 8 }}>
          <Themed spec={spec}>
            <View key={replay} style={{ gap: 12 }}>
              <ComponentPreview id={id} />
            </View>
          </Themed>
          <View style={{ alignSelf: 'flex-start' }}><Pill label="Replay motion" onPress={onReplay} /></View>
        </View>

        <View style={{ flex: 1, minWidth: 300, gap: 12 }}>
          <Box title="Genes: pick a variant">
            {Object.keys(sheet.def.genes).map((gene) => (
              <View key={gene} style={{ gap: 6 }}>
                <T size={12} muted>{gene}</T>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                  {geneOptions(genome, spec.tokens, id, gene).map((o) => {
                    const breaks = o.breaks.filter((r) => !disabled.has(r));
                    return <Pill key={o.option} label={o.option} active={sheet.genes[gene] === o.option} warn={breaks.length > 0 ? breaks.join(', ') : undefined} onPress={() => onGene(gene, o.option)} />;
                  })}
                </View>
              </View>
            ))}
            <T faint size={11}>Red variants break a rule with the rest of this genome as it is (listed when you tap); you can still pick them to see why the rule exists.</T>
          </Box>

          <Box title={`Proportions (${sheet.proportions.length})`}>
            {sheet.proportions.length === 0 ? <T faint size={12}>No measured ratio yet; its sizes come from shared tokens.</T> : null}
            {sheet.proportions.map((p) => {
              const [min, max] = p.def.range;
              const pos = Math.min(1, Math.max(0, (p.value - min) / (max - min)));
              return (
                <View key={p.id} style={{ gap: 4 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                    <T size={12} style={{ flex: 1 }}>{p.def.title}</T>
                    <T mono size={12} color={p.ok ? C.ok : C.bad}>{`${p.value.toFixed(2)} in ${min}–${max} · ${Math.round(p.beauty * 100)}%`}</T>
                  </View>
                  <View style={s.track}>
                    <View style={[s.trackMid]} />
                    <View style={[s.trackDot, { left: `${pos * 100}%`, backgroundColor: p.ok ? C.ok : C.bad }]} />
                  </View>
                </View>
              );
            })}
          </Box>

          <Box title="Motion">
            {sheet.motion.map((m) => (
              <View key={m.role} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <T size={12}>{m.role}</T>
                <T mono size={12} muted>{m.duration === 0 ? 'still' : `${m.duration} ms · ${m.curve} · ${Math.round(m.distance)} px`}</T>
              </View>
            ))}
          </Box>

          <Box title={`Rules its genes take part in (${sheet.rules.length})`}>
            {sheet.rules.length === 0 ? <T faint size={12}>None: any variant of its genes keeps every rule.</T> : null}
            {sheet.rules.map((r) => {
              const rule = GENOME_RULES.find((x) => x.id === r)!;
              const message = rule.check(genome, spec.tokens);
              return (
                <View key={r} style={{ flexDirection: 'row', gap: 8 }}>
                  <T color={message ? C.bad : C.ok}>{message ? '✕' : '✓'}</T>
                  <T size={12} style={{ flex: 1 }}>{`${rule.title}${message ? `: ${message}` : ''}`}</T>
                </View>
              );
            })}
          </Box>
        </View>
      </View>

      <Box title={`Tokens it reads (${sheet.tokens.length})`}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16 }}>
          {[...groups.entries()].map(([g, rows]) => (
            <View key={g} style={{ minWidth: 220, gap: 2 }}>
              <T size={11} faint bold>{g}</T>
              {rows.map(([path, v]) => (
                <View key={path} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10 }}>
                  <T mono size={12} muted>{path.slice(g.length + 1) || g}</T>
                  <Value v={v} />
                </View>
              ))}
            </View>
          ))}
        </View>
      </Box>
    </View>
  );
};

/* ------------------------------ Foundations ------------------------------ */

const Foundations = ({ spec, system, replay, onReplay }: { spec: AppSpec; system: DesignSystem; replay: number; onReplay: () => void }) => {
  const c = system.colors;
  const roles = Object.entries(system.ui.motion.roles) as [MotionRole, { duration: number; curve: string; distance: number }][];
  const longest = Math.max(1, ...roles.map(([, m]) => m.duration));
  return (
    <View style={{ gap: 16 }}>
      <Box title="Colour: derived from one brand colour">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {Object.entries(c).map(([k, hex]) => (
            <View key={k} style={{ width: 120, gap: 4 }}>
              <View style={{ height: 48, borderRadius: 8, backgroundColor: hex, borderWidth: 1, borderColor: C.border }} />
              <T size={12}>{k}</T>
              <T mono size={11} faint>{hex}</T>
            </View>
          ))}
        </View>
        <View style={{ gap: 2 }}>
          {CONTRAST_RULES.map((r) => {
            const ratio = contrastRatio(c[r.fg], c[r.bg]);
            return <T key={`${r.fg}-${r.bg}`} mono size={11} color={ratio >= r.min ? C.muted : C.bad}>{`${r.fg} on ${r.bg}: ${ratio.toFixed(2)}:1 (needs ${r.min})`}</T>;
          })}
        </View>
      </Box>
      <Box title={`Type: ratio ${spec.tokens.typeRatio}, ${findFont(fitnessCatalog, spec.tokens.font)?.label ?? spec.tokens.font}`}>
        <Themed spec={spec} width={560}>
          {(['display', 'title', 'body', 'label', 'caption'] as const).map((v) => (
            <Txt key={v} variant={v}>{`${v[0]!.toUpperCase()}${v.slice(1)} ${system.type[v].size}/${system.type[v].lineHeight}`}</Txt>
          ))}
        </Themed>
      </Box>
      <Box title="Spacing: one ladder, every gap">
        {Object.entries(system.ui.space).map(([k, v]) => (
          <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <T mono size={12} muted style={{ width: 90 }}>{k}</T>
            <View style={{ width: Math.min(400, v * 3), height: 10, backgroundColor: C.accent, borderRadius: 2 }} />
            <T mono size={12}>{v}</T>
          </View>
        ))}
      </Box>
      <Box title="Shape">
        <View style={{ flexDirection: 'row', gap: 12, flexWrap: 'wrap' }}>
          {Object.entries(system.radius).filter(([k]) => k !== 'full').map(([k, r]) => (
            <View key={k} style={{ alignItems: 'center', gap: 4 }}>
              <View style={{ width: 64, height: 64, borderRadius: r, borderWidth: 2, borderColor: C.accent }} />
              <T mono size={11} muted>{`${k} ${r}`}</T>
            </View>
          ))}
        </View>
      </Box>
      <Box title="Motion: duration grows with distance" right={<Pill label="Replay" onPress={onReplay} />}>
        {roles.map(([role, m]) => (
          <View key={role} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <T mono size={12} muted style={{ width: 90 }}>{role}</T>
            <View style={{ width: 300, height: 10, backgroundColor: C.panelAlt, borderRadius: 2 }}>
              <View style={{ width: `${(m.duration / longest) * 100}%`, height: 10, backgroundColor: C.accent, borderRadius: 2 }} />
            </View>
            <T mono size={12}>{m.duration === 0 ? 'still' : `${m.duration} ms · ${m.curve} · ${Math.round(m.distance)} px`}</T>
          </View>
        ))}
        <T faint size={11}>{`Stagger ${system.ui.motion.stagger} ms · press to ${system.ui.motion.pressScale} · spring ${system.ui.motion.spring.speed}/${system.ui.motion.spring.bounciness}`}</T>
        <Themed spec={spec}>
          <View key={replay} style={{ gap: 12 }}>
            <ComponentPreview id="card" />
            <ComponentPreview id="progress" />
          </View>
        </Themed>
      </Box>
    </View>
  );
};

/* ------------------------------ Rules ------------------------------ */

const Rules = ({ spec, system, disabled, onToggle }: { spec: AppSpec; system: DesignSystem; disabled: ReadonlySet<string>; onToggle: (id: string) => void }) => {
  const genome = completeGenome(spec.components, spec.tokens);
  const proportions = new Map(measureProportions(system).map((p) => [p.id, p]));
  const groups: { title: string; intro: string; rows: { id: string; title: string; source: string; message: string | null }[] }[] = [
    { title: 'Design system', intro: 'Whole-system rules: grid, contrast, type scale, touch targets, depth.', rows: RULES.map((r) => ({ id: r.id, title: r.title, source: r.source, message: r.check(system, spec.brand.scheme) })) },
    {
      title: 'Proportions',
      intro: 'Each part measured against the part it sits on (anatomy.ts).',
      rows: PROPORTIONS.map((p) => {
        const m = proportions.get(p.id)!;
        return { id: p.id, title: p.title, source: p.source, message: m.ok ? null : `${m.value.toFixed(2)} outside ${p.range[0]}–${p.range[1]}` };
      }),
    },
    { title: 'Motion', intro: 'How every animation role relates to the others (motion.ts).', rows: MOTION_RULES.map((r) => ({ id: r.id, title: r.title, source: r.source, message: r.check(system.ui.motion) })) },
    { title: 'Component genome', intro: 'Links between component variants chosen separately (components.ts).', rows: GENOME_RULES.map((r) => ({ id: r.id, title: r.title, source: r.source, message: r.check(genome, spec.tokens) })) },
  ];
  return (
    <View style={{ gap: 16 }}>
      <T muted>Switch a rule off and shuffle: the generator stops enforcing it, so you can see what it was preventing. Switched-off rules come back on reload.</T>
      {groups.map((g) => (
        <Box key={g.title} title={`${g.title} (${g.rows.length})`}>
          <T faint size={12}>{g.intro}</T>
          {g.rows.map((r) => {
            const off = disabled.has(r.id);
            return (
              <View key={r.id} style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
                <T color={off ? C.faint : r.message ? C.bad : C.ok}>{off ? '–' : r.message ? '✕' : '✓'}</T>
                <View style={{ flex: 1 }}>
                  <T size={13} faint={off}>{r.title}</T>
                  {r.message && !off ? <T mono size={11} color={C.bad}>{r.message}</T> : null}
                  <Pressable onPress={() => void Linking.openURL(r.source.split(/[ ;]/)[0]!)} accessibilityRole="link">
                    <T size={11} faint>{r.source}</T>
                  </Pressable>
                </View>
                <Pill label={off ? 'off' : 'on'} active={!off} onPress={() => onToggle(r.id)} />
              </View>
            );
          })}
        </Box>
      ))}
    </View>
  );
};

/* ------------------------------ Experiment ------------------------------ */

const AFFECTED_SHOWN = 4;
const SAMPLE = ['button', 'chip', 'list-row', 'stat-tile', 'switch'] as const;

const Experiment = ({ spec, seed, disabled }: { spec: AppSpec; seed: number; disabled: ReadonlySet<string> }) => {
  const [knob, setKnob] = useState<Knob>('density');
  const options: readonly (string | number)[] = knob === 'font' ? FONT_OPTIONS : knob === 'proportion' ? PROPORTION_STEPS : knob === 'primary' ? PRIMARY_SWATCHES : KNOB_OPTIONS[knob];
  const [to, setTo] = useState<string | number | null>(null);
  const run = useMemo(() => experiment(spec, knob, to ?? undefined), [spec, knob, to]);
  const after = useMemo(() => withKnobs(spec, { [knob]: run.to }), [spec, knob, run.to]);
  const affected = useMemo(() => {
    const moved = new Set(run.changes.map((c) => c.path));
    return COMPONENTS.map((c) => ({ id: c.id, label: c.label, n: componentSheet(spec, c.id).tokens.filter(([p]) => moved.has(p)).length })).filter((x) => x.n > 0).sort((a, b) => b.n - a.n);
  }, [spec, run]);
  const byArea = new Map<string, number>();
  for (const ch of run.changes) {
    const area = ch.path.startsWith('ui.') ? ch.path.split('.').slice(0, 2).join('.') : ch.path.split('.')[0]!;
    byArea.set(area, (byArea.get(area) ?? 0) + 1);
  }
  const six = useMemo(() => shuffleSet(seed, 6, disabled), [seed, disabled]);
  const distances = six.flatMap((a, i) => six.slice(i + 1).map((b) => libraryDistance(a, b)));
  return (
    <View style={{ gap: 16 }}>
      <Box title="Experiment 1: turn one input, watch what moves">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {KNOBS.map((k) => <Pill key={k} label={KNOB_TEXT[k].label} active={k === knob} onPress={() => { setKnob(k); setTo(null); }} />)}
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {options.map((o) => <Pill key={String(o)} label={knob === 'font' ? findFont(fitnessCatalog, String(o))?.label ?? String(o) : String(o)} active={o === run.to} onPress={() => setTo(o)} />)}
        </View>
        <T>{`${KNOB_TEXT[knob].label} → ${String(run.to)}: ${run.changes.length} tokens change, reaching ${affected.length} of ${COMPONENTS.length} components.`}</T>
        <T faint size={12}>{[...byArea.entries()].map(([a, n]) => `${a} ${n}`).join(' · ')}</T>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16 }}>
          {affected.slice(0, AFFECTED_SHOWN).map((a) => (
            <View key={a.id} style={{ gap: 6 }}>
              <T size={12} muted>{`${a.label}: ${a.n} tokens`}</T>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {[{ label: 'before', lib: spec }, { label: 'after', lib: after }].map((x) => (
                  <View key={x.label} style={{ gap: 4 }}>
                    <T faint size={11}>{x.label}</T>
                    <Themed spec={x.lib} width={260}><ComponentPreview id={a.id} /></Themed>
                  </View>
                ))}
              </View>
            </View>
          ))}
        </View>
        <View style={{ gap: 1 }}>
          {run.changes.slice(0, 80).map((ch) => (
            <View key={ch.path} style={{ flexDirection: 'row', gap: 10 }}>
              <T mono size={11} muted style={{ flex: 1 }}>{ch.path}</T>
              <Value v={ch.before} />
              <T faint size={11}>→</T>
              <Value v={ch.after} />
            </View>
          ))}
          {run.changes.length > 80 ? <T faint size={11}>{`…and ${run.changes.length - 80} more`}</T> : null}
        </View>
      </Box>

      <Box title="Experiment 2: six shuffles, same rules">
        <T>{`Each drawn as far as the rules allow from the ones before it. Pairwise difference ${Math.min(...distances).toFixed(2)} at least, ${(distances.reduce((a, b) => a + b, 0) / distances.length).toFixed(2)} on average (0 = identical colour, intents, component genes and proportions; 1 = nothing shared).`}</T>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
          {six.map((lib, i) => (
            <Themed key={i} spec={lib} width={300}>
              {SAMPLE.map((id) => <ComponentPreview key={id} id={id} />)}
            </Themed>
          ))}
        </View>
      </Box>
    </View>
  );
};

/* ------------------------------ Page ------------------------------ */

export const Library = () => {
  const { width } = useWindowDimensions();
  const wide = width >= 1000;
  const [seed, setSeed] = useState(initialSeed);
  const [disabled, setDisabled] = useState<ReadonlySet<string>>(new Set());
  const [spec, setSpec] = useState<AppSpec>(() => shuffleLibrary(initialSeed()));
  const [previous, setPrevious] = useState<AppSpec | null>(null);
  const [tab, setTab] = useState<Tab>('components');
  const [selected, setSelected] = useState('button');
  const [replay, setReplay] = useState(0);
  const system = useMemo(() => systemOf(spec), [spec]);
  const reach = useMemo(() => knobReach(spec), [spec]);
  const pairing = findFont(fitnessCatalog, spec.tokens.font);
  useFaces(pairing ? [pairing.display.family, pairing.body.family] : ['inter']);
  const tokenCount = useMemo(() => Object.keys(flattenTokens(system)).length, [system]);

  const shuffle = () => {
    const next = seed + 1;
    setPrevious(spec);
    setSeed(next);
    setUrlSeed(next);
    setSpec(shuffleLibrary(next, disabled, [spec]));
    setReplay((r) => r + 1);
  };
  const onKnob = (k: Knob, v: string | number) => {
    setPrevious(spec);
    setSpec(withKnobs(spec, { [k]: v }));
  };
  const onGene = (gene: string, option: string) => {
    const genome = completeGenome(spec.components, spec.tokens);
    setSpec({ ...spec, components: { ...genome, [selected]: { ...genome[selected], [gene]: option } } });
  };
  const issues = libraryIssues(spec, disabled);

  const sidebar = (
    <View style={[s.sidebar, wide ? { width: 320 } : null]}>
      <Pressable onPress={shuffle} accessibilityRole="button" style={s.shuffle}>
        <T bold color={C.bg} size={15}>Shuffle the library</T>
      </Pressable>
      <T faint size={12}>{`Seed ${seed}${previous ? ` · ${libraryDistance(previous, spec).toFixed(2)} from the last one` : ''}`}</T>
      <View style={[s.status, { borderColor: issues.length ? C.bad : C.ok }]}>
        <T size={12} color={issues.length ? C.bad : C.ok}>
          {issues.length === 0 ? `Every rule holds (${RULES.length + PROPORTIONS.length + MOTION_RULES.length + GENOME_RULES.length - disabled.size} on).` : `${issues.length} rule${issues.length > 1 ? 's' : ''} broken:`}
        </T>
        {issues.slice(0, 4).map((m) => <T key={m} size={11} color={C.bad}>{m}</T>)}
      </View>
      <T faint size={12}>{`${tokenCount} tokens · ${COMPONENTS.length} components, all derived from the inputs below.`}</T>
      <Inputs spec={spec} onKnob={onKnob} reach={reach} />
    </View>
  );

  const main = (
    <View style={{ flex: 1, gap: 16, minWidth: 0 }}>
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
        {(['components', 'foundations', 'rules', 'experiment'] as const).map((t) => <Pill key={t} label={t[0]!.toUpperCase() + t.slice(1)} active={tab === t} onPress={() => setTab(t)} />)}
      </View>
      {tab === 'components' ? (
        <View style={{ flexDirection: wide ? 'row' : 'column', gap: 16 }}>
          <View style={[s.list, wide ? { width: 200 } : { flexDirection: 'row', flexWrap: 'wrap' }]}>
            {(['atom', 'molecule', 'organism'] as const).map((level) => (
              <View key={level} style={{ gap: 2 }}>
                <T size={11} faint bold style={{ textTransform: 'uppercase', letterSpacing: 1, marginTop: 8 }}>{`${level}s`}</T>
                {COMPONENTS.filter((c) => c.level === level).map((c) => (
                  <Pressable key={c.id} onPress={() => setSelected(c.id)} accessibilityRole="button" accessibilityState={{ selected: selected === c.id }} style={[s.listItem, selected === c.id ? s.listItemOn : null]}>
                    <T size={13} color={selected === c.id ? C.text : C.muted}>{c.label}</T>
                  </Pressable>
                ))}
              </View>
            ))}
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <ComponentPage spec={spec} id={selected} onGene={onGene} replay={replay} onReplay={() => setReplay((r) => r + 1)} reach={reach} disabled={disabled} />
          </View>
        </View>
      ) : null}
      {tab === 'foundations' ? <Foundations spec={spec} system={system} replay={replay} onReplay={() => setReplay((r) => r + 1)} /> : null}
      {tab === 'rules' ? <Rules spec={spec} system={system} disabled={disabled} onToggle={(id) => setDisabled((d) => { const n = new Set(d); if (n.has(id)) n.delete(id); else n.add(id); return n; })} /> : null}
      {tab === 'experiment' ? <Experiment spec={spec} seed={seed} disabled={disabled} /> : null}
    </View>
  );

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ padding: wide ? 32 : 16, gap: 24 }}>
      <View style={{ gap: 6, maxWidth: 900 }}>
        <T faint size={12} bold style={{ letterSpacing: 1.5 }}>APPGENOME UI</T>
        <T size={wide ? 36 : 28} bold>A UI library that rebuilds itself</T>
        <T muted>
          Shuffle and every token, component variant and animation is drawn again: different from the last library, and still inside every rule below. Turn an input to see what it reaches, pick a component's variants, switch rules off, or run the experiments.
        </T>
        <View style={{ flexDirection: 'row', gap: 16 }}>
          <Pressable onPress={() => void Linking.openURL('?view=studio')} accessibilityRole="link"><T color={C.accent}>See it build 4 gym apps →</T></Pressable>
          <Pressable onPress={() => void Linking.openURL(SOURCE_URL)} accessibilityRole="link"><T color={C.accent}>Source</T></Pressable>
        </View>
      </View>
      <View style={{ flexDirection: wide ? 'row' : 'column', gap: 24, alignItems: 'flex-start' }}>
        {sidebar}
        {main}
      </View>
    </ScrollView>
  );
};

const s = StyleSheet.create({
  sidebar: { backgroundColor: C.panel, borderRadius: 14, padding: 16, gap: 12, borderWidth: 1, borderColor: C.border, alignSelf: 'stretch' },
  shuffle: { backgroundColor: C.accent, borderRadius: 10, paddingVertical: 12, alignItems: 'center', minHeight: 44, justifyContent: 'center' },
  status: { borderWidth: 1, borderRadius: 8, padding: 10, gap: 4 },
  pill: { paddingHorizontal: 12, minHeight: 32, justifyContent: 'center', borderRadius: 999, borderWidth: 1, borderColor: C.border, backgroundColor: C.panelAlt },
  pillOn: { backgroundColor: C.text, borderColor: C.text },
  pillWarn: { borderColor: C.bad },
  colorDot: { width: 32, height: 32, borderRadius: 16, borderWidth: 2, borderColor: C.border },
  colorDotOn: { borderColor: C.text, borderWidth: 3 },
  box: { backgroundColor: C.panel, borderRadius: 14, padding: 16, gap: 10, borderWidth: 1, borderColor: C.border },
  boxHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  track: { height: 8, borderRadius: 4, backgroundColor: C.panelAlt, justifyContent: 'center' },
  trackMid: { position: 'absolute', left: '50%', width: 1, height: 8, backgroundColor: C.faint },
  trackDot: { position: 'absolute', width: 10, height: 10, borderRadius: 5, marginLeft: -5 },
  list: { gap: 2 },
  listItem: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 6, minHeight: 32, justifyContent: 'center' },
  listItemOn: { backgroundColor: C.panelAlt },
});
