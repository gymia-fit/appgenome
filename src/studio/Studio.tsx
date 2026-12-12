import { useRef, useState, type ReactNode } from 'react';
import { Linking, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { APPS, APP_IDS } from '../apps';
import { fitnessCatalog } from '../domain/fitness/catalog';
import { typeFitFor } from '../engine/catalog';
import { parseInstruction } from '../engine/chat';
import { structuralDistance } from '../engine/generate';
import { checkDesignRules, RULES, systemFor, type DesignSystem } from '../engine/design-rules';
import { applyOps, shuffleSpec } from '../engine/ops';
import { componentCode, COMPONENTS, defaultGenome, genomeCode, GENOME_RULES, type Genome } from '../engine/components';
import type { AppSpec } from '../engine/spec';
import { validateSpec } from '../engine/validate';
import { STYLE_DIMS } from '../engine/vector';
import { AppRuntime } from '../runtime/AppRuntime';
import { Skeleton } from '../skeleton/Skeleton';
import { DIM_NAME, explainSpec } from './explain';
import { TokenMap } from './TokenMap';

/**
 * Public studio page: explains the idea, then shows one generated app at a
 * time next to what the engine read from the brand, what it chose and why,
 * and a chat box that edits the app through validated operations.
 */

const SOURCE_URL = 'https://github.com/gymia-fit/appgenome';

const C = {
  bg: '#0b0d12',
  surface: '#131720',
  surfaceAlt: '#1a1f2a',
  border: '#252b38',
  text: '#eef1f6',
  muted: '#9aa3b2',
  faint: '#6b7383',
  accent: '#6aa6ff',
  ok: '#4cc38a',
  warn: '#f5a524',
  danger: '#ff6b6b',
};

/** Hand-written one-liners for the bundled demo gyms; generated apps fall back to their tagline. */
const STORY: Record<string, { kicker: string; line: string }> = {
  'corner-gym': { kicker: 'Minimal', line: 'A neighbourhood big-box gym. Calm, minimal blue brand, so a menu hub and a home that is one big start button.' },
  'bloom-studio': { kicker: 'Calm', line: 'A yoga and mobility studio. Soft, warm photo and a sage logo, so a quiet hub, a guided flow and a journal.' },
  'iron-forge': { kicker: 'Intense', line: 'A CrossFit box. Hot orange, dark, dense photo, so tabs with a More sheet, a numbers dashboard and a lifting HUD.' },
  'apex-lab': { kicker: 'Data-heavy', line: 'A personal-training lab. Dark, technical brand, so tabs with a More sheet and a command-centre home full of charts.' },
};

/**
 * Calmest first. All four gyms have the same features switched on, so every
 * difference between their apps comes from the brand and the gym type.
 */
const ORDER = ['corner-gym', 'bloom-studio', 'iron-forge', 'apex-lab'];
const ORDERED_IDS = [...APP_IDS].sort((a, b) => (ORDER.indexOf(a) + 1 || 99) - (ORDER.indexOf(b) + 1 || 99));

/** Every feature the fitness catalog knows, so missing ones can be shown as off. */
const ALL_FEATURES = [...new Set([
  ...fitnessCatalog.intents.map((i) => i.requiresFeature),
  ...fitnessCatalog.screens.map((x) => x.requiresFeature),
].filter((f): f is string => Boolean(f)))];

const SUGGESTIONS = ['make it purple', 'rounder corners', 'no borders', 'more space', 'use a tab bar', 'move the streak to the top', 'add gym news', "we're a crossfit box", 'dark mode', 'use the serif font'];

const STEPS = [
  { n: '1', title: 'Read the brand', body: 'The owner uploads a logo and a photo of the gym. A small Rust program clusters their colours and measures brightness, warmth, contrast and detail.', code: 'logo.png + photo.png → palette + 8 numbers' },
  { n: '2', title: 'Turn it into numbers', body: 'The brand becomes a style vector: energy, calm, warmth, minimalism, density, community, premium, playfulness, each from 0 to 1. Every layout option carries the same eight numbers.', code: 'energy .73 · density .97 · calm .32 …' },
  { n: '3', title: 'Match, don’t template', body: 'For each decision (navigation, every screen, block order, type, voice) the engine picks the option whose numbers fit the brand best, and avoids copying gyms with near-identical brands.', code: 'AppSpec.json  (no code generated)' },
  { n: '4', title: 'Edit by talking', body: 'The owner types what they want. Requests become typed operations; anything that would break contrast, hide a required screen or overflow the navigation is refused. Edited parts stay locked.', code: '"make it purple" → setPrimaryColor' },
];

const SKELETON_PARTS = [
  { name: 'types.ts', what: 'Workouts, sessions, classes, meals, body entries, posts, products: plain data.' },
  { name: 'FitnessBackend', what: 'One interface to the server. The demo uses an in-memory version; a real gym plugs in its API.' },
  { name: 'sessionReducer', what: 'The workout engine: sets, rest timers, skipping, finishing. Pure function, unit tested.' },
  { name: 'insights.ts', what: 'Streaks, weekly volume, personal records, macro totals, readiness band. Pure functions.' },
  { name: 'core.ts', what: 'The store and every action: book or waitlist, log meal, checkout, send to coach, delete account.' },
  { name: 'use…Model()', what: 'One hook per screen intent. Generated screens only render what these return.' },
];

type Log = { text: string; kind: 'you' | 'ok' | 'no' | 'info' };

/* ---------------- small building blocks ---------------- */

const openUrl = (url: string) => void Linking.openURL(url);

const Section = ({ eyebrow, title, intro, children, onLayout }: { eyebrow: string; title: string; intro?: string; children: ReactNode; onLayout?: (y: number) => void }) => (
  <View style={s.section} onLayout={(e) => onLayout?.(e.nativeEvent.layout.y)}>
    <Text style={s.eyebrow}>{eyebrow}</Text>
    <Text style={s.h2}>{title}</Text>
    {intro ? <Text style={s.lede}>{intro}</Text> : null}
    {children}
  </View>
);

const Chip = ({ label, active, onPress, hint }: { label: string; active?: boolean; onPress: () => void; hint?: string }) => (
  <Pressable
    accessibilityRole="button"
    accessibilityState={{ selected: active }}
    onPress={onPress}
    style={({ hovered, pressed }: { hovered?: boolean; pressed: boolean }) => [
      s.chip,
      active && s.chipActive,
      hovered && !active && { borderColor: C.faint },
      pressed && { transform: [{ scale: 0.97 }] },
    ]}
  >
    <Text style={[s.chipText, active && { color: C.bg }]}>{label}</Text>
    {hint ? <Text style={[s.chipHint, active && { color: C.bg }]}>{hint}</Text> : null}
  </Pressable>
);

const DnaBar = ({ label, value }: { label: string; value: number }) => (
  <View style={s.dnaRow}>
    <Text style={s.dnaLabel}>{label}</Text>
    <View style={s.dnaTrack}>
      <View style={s.dnaMid} />
      <View style={[s.dnaFill, { width: `${Math.round(value * 100)}%`, opacity: 0.35 + Math.abs(value - 0.5) * 1.3 }]} />
    </View>
    <Text style={s.dnaValue}>{value.toFixed(2)}</Text>
  </View>
);

/* ---------------- derived design system ---------------- */

const SystemCard = ({ system }: { system: DesignSystem }) => {
  const t = system.type;
  const i = system.intent;
  return (
    <View style={s.card}>
      <Text style={s.cardTitle}>Design system, derived by rules</Text>
      <Text style={s.caption}>
        The engine stores only five intents ({i.density} spacing, {i.shape} shape, {i.elevation} elevation, type ratio {i.typeRatio}, {i.motion} motion). Every value below is computed from them by the design rules, and re-checked.
      </Text>
      <View style={{ gap: 4 }}>
        {(['display', 'title', 'body', 'label'] as const).map((k) => (
          <View key={k} style={{ flexDirection: 'row', alignItems: 'baseline', gap: 10 }}>
            <Text style={[s.choiceLabel, { width: 64 }]}>{k}</Text>
            <Text numberOfLines={1} style={{ color: C.text, fontSize: Math.min(t[k].size, 32), lineHeight: Math.min(t[k].lineHeight, 36), flex: 1 }}>
              Aa {t[k].size}/{t[k].lineHeight}
            </Text>
          </View>
        ))}
      </View>
      <View style={[s.choice, { alignItems: 'flex-end' }]}>
        <Text style={s.choiceLabel}>Spacing</Text>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6, flex: 1, flexWrap: 'wrap' }}>
          {system.space.slice(1).map((v, k) => (
            <View key={k} style={{ alignItems: 'center', gap: 2 }}>
              <View style={{ width: v, height: v, backgroundColor: C.accent, opacity: 0.7 }} />
              <Text style={s.dnaValue}>{v}</Text>
            </View>
          ))}
        </View>
      </View>
      <View style={[s.choice, { alignItems: 'flex-end' }]}>
        <Text style={s.choiceLabel}>Radius</Text>
        <View style={{ flexDirection: 'row', gap: 10, flex: 1 }}>
          {(['sm', 'md', 'lg', 'xl'] as const).map((k) => (
            <View key={k} style={{ alignItems: 'center', gap: 2 }}>
              <View style={{ width: 40, height: 40, borderTopLeftRadius: system.radius[k], borderWidth: 2, borderColor: C.accent, borderRightWidth: 0, borderBottomWidth: 0 }} />
              <Text style={s.dnaValue}>{system.radius[k]}</Text>
            </View>
          ))}
        </View>
      </View>
      <View style={s.choice}>
        <Text style={s.choiceLabel}>Sizes</Text>
        <Text style={[s.caption, { flex: 1 }]}>
          button {system.size.button} · chip {system.size.chip} (touch {system.size.touch}) · row {system.size.row} · inset {system.inset} · border {system.border.width}px · motion {system.motion.short}/{system.motion.medium}/{system.motion.long} ms
        </Text>
      </View>
    </View>
  );
};

/* ---------------- one app, explained ---------------- */

/**
 * The component genome as a tree: atoms, then what is built from them. A code is
 * the component's prefix, one letter per gene, and (for composites) a hash over
 * the codes of what it uses, so a changed atom shows up in every parent.
 */
const GenomeCard = ({ genome, before }: { genome: Genome; before: Genome | null }) => {
  const seen = new Map<string, string>();
  const old = new Map<string, string>();
  const code = (id: string) => componentCode(genome, id, seen);
  const was = (id: string) => (before ? componentCode(before, id, old) : null);
  const levels = [
    ['atom', 'Atoms: own genes only'],
    ['molecule', 'Molecules: built from atoms'],
    ['organism', 'Organisms: whole regions'],
  ] as const;
  return (
    <View style={s.card}>
      <Text style={s.cardTitle}>Component genome · {genomeCode(genome)}</Text>
      <Text style={s.caption}>
        Each component has genes (its variants). Composite codes include the codes of the parts they use, so changing a button changes every hero built on it. Shuffle samples atoms first, then their parents, through {GENOME_RULES.length} link rules.
      </Text>
      {levels.map(([level, title]) => (
        <View key={level} style={{ gap: 6, marginTop: 6 }}>
          <Text style={[s.caption, { color: C.text, fontWeight: '700' }]}>{title}</Text>
          {COMPONENTS.filter((c) => c.level === level).map((c) => {
            const now = code(c.id);
            const changed = before !== null && was(c.id) !== now;
            return (
              <View key={c.id} style={s.choice}>
                <Text style={[s.mono, { width: 96, color: changed ? C.accent : C.text, fontWeight: changed ? '700' : '400' }]}>{now}</Text>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={[s.caption, { color: C.text }]}>
                    {c.label}: {Object.entries(genome[c.id] ?? {}).map(([g, v]) => `${g} ${v}`).join(' · ')}
                  </Text>
                  {c.uses.length > 0 ? <Text style={[s.caption, { fontSize: 12 }]}>uses {c.uses.map((u) => code(u)).join(', ')}</Text> : null}
                </View>
              </View>
            );
          })}
        </View>
      ))}
      <Text style={[s.caption, { marginTop: 6 }]}>Link rules: {GENOME_RULES.map((g) => g.title.toLowerCase()).join('; ')}.</Text>
    </View>
  );
};

const Showcase = ({ id, spec, onChange, wide, phoneWidth }: { id: string; spec: AppSpec; onChange: (next: AppSpec) => void; wide: boolean; phoneWidth: number }) => {
  const entry = APPS[id]!;
  const [text, setText] = useState('');
  const [log, setLog] = useState<Log[]>([]);
  const [shuffles, setShuffles] = useState(0);
  const [before, setBefore] = useState<Genome | null>(null);
  const [view, setView] = useState<'app' | 'gallery'>('app');
  const genome = spec.components ?? defaultGenome(spec.tokens);
  const shuffle = () => {
    const n = shuffles + 1;
    setBefore(genome);
    setShuffles(n);
    // Seed from the brand and the shuffle count: same clicks, same layouts (shareable, testable).
    onChange(shuffleSpec(spec, fitnessCatalog, (spec.brand.seed ^ (n * 2654435761)) >>> 0));
  };
  const reset = () => {
    setBefore(null);
    setShuffles(0);
    onChange(entry.spec);
  };
  const errors = validateSpec(spec, fitnessCatalog).filter((i) => i.level === 'error');
  const choices = explainSpec(spec, fitnessCatalog);
  const story = STORY[id];
  const features = ALL_FEATURES.map((f) => [f, entry.spec.brand.features[f] === true] as const);
  const edited = spec !== entry.spec;

  const send = (instruction: string) => {
    const said = instruction.trim();
    if (!said) return;
    const parsed = parseInstruction(said, spec, fitnessCatalog);
    const next: Log[] = [{ text: said, kind: 'you' }];
    if (parsed.unknown) {
      next.push({ text: 'Not understood. This demo uses a small offline parser; tap a suggestion to see what it knows. In production an LLM produces the same operations.', kind: 'info' });
    } else {
      const result = applyOps(spec, parsed.ops, fitnessCatalog);
      if (result.applied.length > 0) next.push({ text: `Applied: ${parsed.understood.join(', ')}. Locked so a later restyle keeps it.`, kind: 'ok' });
      for (const r of result.rejected) next.push({ text: `Refused to protect the app: ${r.reason}`, kind: 'no' });
      onChange(result.spec);
    }
    setLog((l) => [...next.reverse(), ...l].slice(0, 8));
    setText('');
  };

  const phoneHeight = Math.round(phoneWidth * 2);

  return (
    <View style={[s.showcase, wide && { flexDirection: 'row', alignItems: 'flex-start' }]}>
      <View style={{ alignItems: 'center', gap: 10 }}>
        <View accessibilityRole="tablist" style={[s.wrap, { gap: 6 }]}>
          {(['app', 'gallery'] as const).map((v) => (
            <Pressable key={v} accessibilityRole="tab" accessibilityState={{ selected: view === v }} onPress={() => setView(v)} style={[s.secondary, view === v && { borderColor: C.text, backgroundColor: C.text }]}>
              <Text style={[s.secondaryText, view === v && { color: C.bg }]}>{v === 'app' ? 'App' : 'Components'}</Text>
            </Pressable>
          ))}
        </View>
        <View style={[s.phone, { width: phoneWidth, height: phoneHeight }]}>
          <AppRuntime key={`${id}:${spec.fingerprint}:${genomeCode(genome)}:${view}`} spec={spec} logo={entry.logo} photo={entry.photo} view={view} />
        </View>
        <View style={[s.wrap, { gap: 10, justifyContent: 'center' }]}>
          <Pressable accessibilityRole="button" accessibilityLabel="Shuffle the layout" onPress={shuffle} style={({ pressed }) => [s.primary, pressed && { transform: [{ scale: 0.97 }] }]}>
            <Text style={s.primaryText}>⤮ Shuffle layout</Text>
          </Pressable>
          {edited ? (
            <Pressable accessibilityRole="button" onPress={reset} style={s.secondary}>
              <Text style={s.secondaryText}>Reset</Text>
            </Pressable>
          ) : null}
        </View>
        <Text style={[s.caption, { textAlign: 'center', maxWidth: phoneWidth }]}>
          {shuffles > 0
            ? `Shuffle ${shuffles}: new structure and component genome ${genomeCode(genome)}, same brand. Every rule re-checked.`
            : 'Live app. Tap around, or shuffle: another layout the rules allow, same brand colours, fonts and voice.'}
        </Text>
        {Platform.OS === 'web' ? (
          <Text accessibilityRole="link" style={s.link} onPress={() => openUrl(`${window.location.pathname}?app=${id}`)}>
            Open full screen ↗
          </Text>
        ) : null}
      </View>

      <View style={[s.panel, wide && { flex: 1 }]}>
        <View style={{ gap: 6 }}>
          {story ? <Text style={s.eyebrow}>{story.kicker}</Text> : null}
          <Text style={s.h3}>{spec.brand.name}</Text>
          <Text style={s.body}>{story?.line ?? spec.brand.tagline ?? ''}</Text>
        </View>

        <View style={s.card}>
          <Text style={s.cardTitle}>What the engine read</Text>
          <Text style={s.caption}>From the logo and photo (Rust), plus the features the owner switched on.</Text>
          <View style={s.inputs}>
            <View style={{ alignItems: 'center', gap: 6 }}>
              <View style={[s.swatch, { backgroundColor: entry.spec.brand.primary }]} />
              <Text style={s.mono}>{entry.spec.brand.primary}</Text>
            </View>
            <View style={{ flex: 1, gap: 6 }}>
              <Text style={s.caption}>Features (green = this gym has it)</Text>
              <View style={s.wrap}>
                {features.map(([f, on]) => <Text key={f} style={on ? s.tagOn : s.tagOff}>{on ? '✓ ' : ''}{f}</Text>)}
              </View>
            </View>
          </View>
          <Text style={[s.caption, { marginTop: 4 }]}>Style vector (centre line = neutral 0.5)</Text>
          {STYLE_DIMS.map((d) => <DnaBar key={d} label={DIM_NAME[d]} value={spec.brand.vector[d]} />)}
        </View>

        <SystemCard system={systemFor(spec.tokens, typeFitFor(fitnessCatalog, spec.tokens.font))} />

        <GenomeCard genome={genome} before={before} />

        <View style={s.card}>
          <Text style={s.cardTitle}>What it chose, and why</Text>
          {choices.map((c) => (
            <View key={c.label} style={s.choice}>
              <Text style={s.choiceLabel}>{c.label}</Text>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={s.choiceValue}>{c.value}</Text>
                <Text style={s.caption}>{c.why}</Text>
              </View>
            </View>
          ))}
        </View>

        <View style={s.card}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={s.cardTitle}>Change it by talking to it</Text>
            {edited ? (
              <Pressable accessibilityRole="button" onPress={() => { onChange(entry.spec); setLog([]); }}>
                <Text style={s.link}>Reset to generated</Text>
              </Pressable>
            ) : null}
          </View>
          <Text style={s.caption}>What a gym owner would do. Try one:</Text>
          <View style={s.wrap}>
            {SUGGESTIONS.map((q) => <Chip key={q} label={q} onPress={() => send(q)} />)}
          </View>
          <View style={s.inputRow}>
            <TextInput
              value={text}
              onChangeText={setText}
              onSubmitEditing={() => send(text)}
              placeholder={`Tell ${spec.brand.name} what to change…`}
              placeholderTextColor={C.faint}
              accessibilityLabel={`Instruction for ${spec.brand.name}`}
              style={s.input}
            />
            <Pressable accessibilityRole="button" onPress={() => send(text)} disabled={!text.trim()} style={[s.send, !text.trim() && { opacity: 0.45 }]}>
              <Text style={s.sendText}>Apply</Text>
            </Pressable>
          </View>
          {errors.map((i) => <Text key={i.code + i.path} style={[s.caption, { color: C.danger }]}>⛔ {i.message}</Text>)}
          {log.map((l, i) => (
            <Text key={i} style={[s.caption, l.kind === 'you' ? { color: C.text } : l.kind === 'ok' ? { color: C.ok } : l.kind === 'no' ? { color: C.warn } : null]}>
              {l.kind === 'you' ? '› ' : ''}{l.text}
            </Text>
          ))}
        </View>
      </View>
    </View>
  );
};

/* ---------------- comparison ---------------- */

const Compare = ({ specs }: { specs: Record<string, AppSpec> }) => {
  const rows: { label: string; get: (spec: AppSpec) => string }[] = [
    { label: 'Navigation', get: (x) => x.navigation.archetype },
    { label: 'Places', get: (x) => String(x.navigation.destinations.length) },
    { label: 'Home', get: (x) => x.screens.home?.archetype ?? '–' },
    { label: 'Home blocks', get: (x) => String(x.screens.home?.blocks.length ?? 0) },
    { label: 'Screens', get: (x) => String(Object.keys(x.screens).length) },
    { label: 'Session', get: (x) => x.screens.session?.archetype ?? '–' },
    { label: 'Type', get: (x) => x.tokens.font },
    { label: 'Voice', get: (x) => x.copy.tone },
    { label: 'Scheme', get: (x) => x.brand.scheme },
  ];
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator contentContainerStyle={{ minWidth: '100%' }}>
      <View style={s.table}>
        <View style={s.tr}>
          <Text style={[s.th, s.tdFirst]} />
          {ORDERED_IDS.map((id) => <Text key={id} style={s.th}>{specs[id]!.brand.name}</Text>)}
        </View>
        {rows.map((r) => (
          <View key={r.label} style={s.tr}>
            <Text style={[s.td, s.tdFirst, { color: C.muted }]}>{r.label}</Text>
            {ORDERED_IDS.map((id) => <Text key={id} style={[s.td, s.mono]}>{r.get(specs[id]!)}</Text>)}
          </View>
        ))}
      </View>
    </ScrollView>
  );
};

/* ---------------- page ---------------- */

export const Studio = () => {
  const { width } = useWindowDimensions();
  const wide = width >= 980;
  const narrow = width < 640;
  const phoneWidth = Math.min(390, width - 40);
  const [specs, setSpecs] = useState<Record<string, AppSpec>>(() => Object.fromEntries(APP_IDS.map((id) => [id, APPS[id]!.spec])));
  const [selected, setSelected] = useState<string>(APP_IDS.includes('corner-gym') ? 'corner-gym' : APP_IDS[0]!);
  const scroller = useRef<ScrollView>(null);
  const anchors = useRef<Record<string, number>>({});
  const jump = (key: string) => scroller.current?.scrollTo({ y: Math.max(0, (anchors.current[key] ?? 0) - 12), animated: true });

  const simple = specs['corner-gym'];
  const complex = specs['apex-lab'];
  const spread = simple && complex ? structuralDistance(simple, complex) : null;

  return (
    <ScrollView ref={scroller} style={s.page} contentContainerStyle={{ alignItems: 'center' }}>
      <View style={[s.container, narrow && { paddingHorizontal: 18 }]}>
        <View style={s.topbar}>
          <Text style={s.wordmark}>appgenome</Text>
          <View style={{ flexDirection: 'row', gap: 18 }}>
            {!narrow ? <Text accessibilityRole="link" style={s.navLink} onPress={() => jump('how')}>How it works</Text> : null}
            <Text accessibilityRole="link" style={s.navLink} onPress={() => jump('apps')}>Apps</Text>
            <Text accessibilityRole="link" style={s.navLink} onPress={() => openUrl('./')}>UI library</Text>
            <Text accessibilityRole="link" style={s.navLink} onPress={() => openUrl(SOURCE_URL)}>GitHub ↗</Text>
          </View>
        </View>

        <View style={s.hero}>
          <Text style={s.eyebrow}>Open-source experiment · MIT</Text>
          <Text style={[s.h1, narrow && { fontSize: 34, lineHeight: 40 }]}>Same business logic.{'\n'}Structurally different apps.</Text>
          <Text style={[s.lede, { maxWidth: 680 }]}>
            Most white-label apps swap a logo and a colour, so every customer still gets the same app. appgenome turns each layout option into numbers and matches them against a brand, so a gym’s logo and photo decide the navigation, which screens exist, their layout, block order, typography and voice. The business logic and backend stay shared.
          </Text>
          <View style={[s.wrap, { gap: 12, marginTop: 8 }]}>
            <Pressable accessibilityRole="button" onPress={() => jump('apps')} style={({ pressed }) => [s.primary, pressed && { transform: [{ scale: 0.97 }] }]}>
              <Text style={s.primaryText}>Try the apps ↓</Text>
            </Pressable>
            <Pressable accessibilityRole="link" onPress={() => openUrl(SOURCE_URL)} style={s.secondary}>
              <Text style={s.secondaryText}>Read the code</Text>
            </Pressable>
          </View>
          <View style={[s.stats, narrow && { flexDirection: 'column' }]}>
            <View style={s.stat}><Text style={s.statValue}>{APP_IDS.length} apps + 1</Text><Text style={s.caption}>generated apps plus the bare skeleton, all on one domain core, zero per-app code</Text></View>
            <View style={s.stat}><Text style={s.statValue}>{spread !== null ? spread.toFixed(2) : '–'}</Text><Text style={s.caption}>structural distance, calmest ↔ most intense, same features (1 = nothing shared)</Text></View>
            <View style={s.stat}><Text style={s.statValue}>1029 → 43</Text><Text style={s.caption}>look-alike apps in a simulated fleet of 3,000 gyms, before → after the diversity rule</Text></View>
          </View>
        </View>

        <Section eyebrow="How it works" title="From two images to an app, in four steps" onLayout={(y) => { anchors.current.how = y; }}>
          <View style={[s.steps, wide && { flexDirection: 'row' }]}>
            {STEPS.map((step) => (
              <View key={step.n} style={[s.step, wide && { flex: 1 }]}>
                <Text style={s.stepNumber}>{step.n}</Text>
                <Text style={s.cardTitle}>{step.title}</Text>
                <Text style={s.caption}>{step.body}</Text>
                <Text style={[s.mono, s.code]}>{step.code}</Text>
              </View>
            ))}
          </View>
        </Section>

        <Section
          eyebrow="The skeleton"
          title="First, the part every app shares"
          intro="This is the whole product with the design taken away: no colours, no theme, no generated layout. Booking with a waitlist, the workout engine with rest timers, macros, readiness, checkout, account deletion. Every app on this page is this logic plus a different AppSpec."
        >
          <View style={[s.showcase, wide && { flexDirection: 'row', alignItems: 'flex-start' }]}>
            <View style={{ alignItems: 'center', gap: 10 }}>
              <View style={[s.phone, { width: phoneWidth, height: Math.round(phoneWidth * 1.6), borderColor: '#d4d4d4', backgroundColor: '#fff' }]}>
                <Skeleton />
              </View>
              {Platform.OS === 'web' ? (
                <Text accessibilityRole="link" style={s.link} onPress={() => openUrl(`${window.location.pathname}?app=skeleton`)}>
                  Open the skeleton full screen ↗
                </Text>
              ) : null}
            </View>
            <View style={[s.panel, wide && { flex: 1 }]}>
              <View style={s.card}>
                <Text style={s.cardTitle}>What is in the shared core</Text>
                {SKELETON_PARTS.map((part) => (
                  <View key={part.name} style={s.choice}>
                    <Text style={[s.mono, { width: narrow ? 104 : 150, color: C.accent }]}>{part.name}</Text>
                    <Text style={[s.caption, { flex: 1 }]}>{part.what}</Text>
                  </View>
                ))}
              </View>
              <View style={s.card}>
                <Text style={s.cardTitle}>Try it</Text>
                <Text style={s.caption}>Start a workout and log a set: the rest timer runs. Book a full class: you land on the waitlist. Log a meal: the macro totals move. The generated apps below do exactly the same things, because they call the same hooks; each screen here names the hook it reads.</Text>
              </View>
            </View>
          </View>
        </Section>

        <Section
          eyebrow="The apps"
          title="Same features, four brands: pick one, see why its app looks like that"
          intro="Each app below was generated, not designed. The panel shows the inputs the engine read and the reason behind each choice, computed from the same numbers the generator used."
          onLayout={(y) => { anchors.current.apps = y; }}
        >
          <View style={s.wrap}>
            {ORDERED_IDS.map((id) => (
              <Chip key={id} label={specs[id]!.brand.name} hint={STORY[id]?.kicker} active={id === selected} onPress={() => setSelected(id)} />
            ))}
          </View>
          <Showcase
            key={selected}
            id={selected}
            spec={specs[selected]!}
            onChange={(next) => setSpecs((all) => ({ ...all, [selected]: next }))}
            wide={wide}
            phoneWidth={phoneWidth}
          />
        </Section>

        <Section
          eyebrow="Token map"
          title={`How ${specs[selected]!.brand.name} is wired: change one input, watch the chain`}
          intro="Every block is real: inputs on the left, the token groups they move, then the atoms, molecules and organisms that read them. Links are found by experiment, not drawn by hand. Change an input and the change plays through, link by link, and the app above updates; hover a block to see its values and the components it reaches."
        >
          <TokenMap
            spec={specs[selected]!}
            onChange={(next) => setSpecs((all) => ({ ...all, [selected]: next }))}
            logo={APPS[selected]?.logo}
            photo={APPS[selected]?.photo}
          />
        </Section>

        <Section
          eyebrow="Design rules"
          title={`${RULES.length} published rules, applied and re-checked`}
          intro="Spacing, type, shape, borders, touch targets, contrast and colour roles follow numbers from Material 3, Apple's HIG, WCAG 2.2 and APCA. The generator builds every app so they hold; the validator checks them again after every chat edit and refuses edits that break one."
        >
          <View style={[s.table, { flexGrow: 0, flexShrink: 0, flexBasis: 'auto' }]}>
            <View style={s.tr}>
              <Text style={[s.th, { flex: 2 }]}>Rule</Text>
              {ORDERED_IDS.map((id) => <Text key={id} style={[s.th, { minWidth: 0, textAlign: 'center' }]} numberOfLines={1}>{specs[id]!.brand.name.split(' ')[0]}</Text>)}
            </View>
            {RULES.map((rule) => (
              <View key={rule.id} style={s.tr}>
                <View style={[s.td, { flex: 2, gap: 2 }]}>
                  <Text style={[s.caption, { color: C.text }]}>{rule.title}{rule.level === 'warn' ? ' (advisory)' : ''}</Text>
                  <Text accessibilityRole="link" style={[s.caption, { color: C.accent, fontSize: 11 }]} numberOfLines={1} onPress={() => openUrl(rule.source)}>
                    {rule.source.replace(/^https:\/\//, '').split('/').slice(0, 2).join('/')} ↗
                  </Text>
                </View>
                {ORDERED_IDS.map((id) => {
                  const spec = specs[id]!;
                  const broken = checkDesignRules(systemFor(spec.tokens, typeFitFor(fitnessCatalog, spec.tokens.font)), spec.brand.scheme).some((v) => v.rule === rule.id);
                  return <Text key={id} style={[s.td, { minWidth: 0, textAlign: 'center', color: broken ? C.danger : C.ok, fontWeight: '700' }]}>{broken ? '✕' : '✓'}</Text>;
                })}
              </View>
            ))}
          </View>
        </Section>

        <Section
          eyebrow="Patterns"
          title="What the most successful apps have in common"
          intro="We studied 15 leading fitness and health apps (Strava, Oura, WHOOP, Hevy, Peloton, Duolingo…), 21 gym member apps and NN/g, Apple and Android guidance. What they agree on became rules about what goes where. The style still picks the blocks; these rules then arrange them. Hard rules (red if broken) come from platform guidance; the rest are conventions an owner can knowingly override in chat."
        >
          <View style={[s.table, { flexGrow: 0, flexShrink: 0, flexBasis: 'auto' }]}>
            <View style={s.tr}>
              <Text style={[s.th, { flex: 2 }]}>Pattern</Text>
              {ORDERED_IDS.map((id) => <Text key={id} style={[s.th, { minWidth: 0, textAlign: 'center' }]} numberOfLines={1}>{specs[id]!.brand.name.split(' ')[0]}</Text>)}
            </View>
            {[
              ...(fitnessCatalog.patterns ?? []).map((rule) => ({ rule, type: null as string | null })),
              ...(fitnessCatalog.profiles ?? []).flatMap((p) => (p.patterns ?? []).map((rule) => ({ rule, type: p.id }))),
            ].map(({ rule, type }) => (
              <View key={rule.id} style={s.tr}>
                <View style={[s.td, { flex: 2, gap: 2 }]}>
                  <Text style={[s.caption, { color: C.text }]}>{rule.title}{rule.level === 'error' ? ' (hard)' : ''}</Text>
                  <Text accessibilityRole="link" style={[s.caption, { color: C.accent, fontSize: 11 }]} numberOfLines={1} onPress={() => openUrl(rule.source)}>
                    {rule.source.replace(/^https:\/\//, '').split('/').slice(0, 2).join('/')} ↗
                  </Text>
                </View>
                {ORDERED_IDS.map((id) => {
                  if (type && specs[id]!.brand.profile !== type) return <Text key={id} style={[s.td, { minWidth: 0, textAlign: 'center', color: C.muted }]}>–</Text>;
                  const broken = validateSpec(specs[id]!, fitnessCatalog).some((x) => x.code === `pattern.${rule.id}`);
                  return <Text key={id} style={[s.td, { minWidth: 0, textAlign: 'center', color: broken ? C.danger : C.ok, fontWeight: '700' }]}>{broken ? '✕' : '✓'}</Text>;
                })}
              </View>
            ))}
          </View>
          <Text style={s.caption}>
            Rows for one gym type (big gym, class studio, CrossFit box, personal training, yoga) apply only to gyms of that type (– elsewhere). The type is the one thing an owner states outright; it sets default features, which places earn a tab, and what the home leads with, while the brand's style still shapes the rest. Say "we're a crossfit box" in the chat to switch. Added from the same research: an entry pass that works offline (11 of 21 gym apps have one), gym news on the home screen (members who read the gym feed churn far less in vendor data), and gym challenges. Hiding destinations behind a hub, a More sheet or a top rail now costs score: NN/g measured 57% use of hidden navigation against 86% for visible.
          </Text>
        </Section>

        <Section eyebrow="Side by side" title="Four specs, compared" intro="Every row is a decision the engine made. Edits you make above show up here.">
          <Compare specs={specs} />
        </Section>

        <Section eyebrow="Honest limits" title="What this is not (yet)">
          <View style={{ gap: 8 }}>
            <Text style={s.body}>• The image-to-numbers formulas are heuristics; a vision model could produce the vector instead, the matching does not care.</Text>
            <Text style={s.body}>• The chat here is a small offline parser. In production an LLM returns the same typed operations, and the same validator guards them.</Text>
            <Text style={s.body}>• Demo data is seeded in the browser; a real deployment implements one backend interface per tenant.</Text>
            <Text style={s.body}>• Shipping one store app per customer has app-store policy implications (e.g. Apple 4.2.6). This project is about how the apps are made.</Text>
          </View>
        </Section>

        <View style={s.footer}>
          <Text style={s.caption}>appgenome · MIT licence · everything on this page runs in your browser</Text>
          <Text accessibilityRole="link" style={s.link} onPress={() => openUrl(SOURCE_URL)}>github.com/gymia-fit/appgenome ↗</Text>
        </View>
      </View>
    </ScrollView>
  );
};

const mono = Platform.select({ web: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace', default: 'monospace' });

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: C.bg },
  container: { width: '100%', maxWidth: 1180, paddingHorizontal: 32, paddingBottom: 48 },
  topbar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 20 },
  wordmark: { color: C.text, fontSize: 18, fontWeight: '800', letterSpacing: -0.3 },
  navLink: { color: C.muted, fontSize: 14, fontWeight: '600' },
  hero: { paddingTop: 40, paddingBottom: 56, gap: 14 },
  eyebrow: { color: C.accent, fontSize: 12, fontWeight: '700', letterSpacing: 1.2, textTransform: 'uppercase' },
  h1: { color: C.text, fontSize: 52, lineHeight: 58, fontWeight: '800', letterSpacing: -1.2 },
  h2: { color: C.text, fontSize: 30, lineHeight: 36, fontWeight: '800', letterSpacing: -0.6 },
  h3: { color: C.text, fontSize: 26, lineHeight: 32, fontWeight: '800' },
  lede: { color: C.muted, fontSize: 17, lineHeight: 27 },
  body: { color: C.muted, fontSize: 15, lineHeight: 23 },
  caption: { color: C.muted, fontSize: 13, lineHeight: 19 },
  mono: { fontFamily: mono, color: C.text, fontSize: 12 },
  link: { color: C.accent, fontSize: 14, fontWeight: '600' },
  primary: { backgroundColor: C.accent, paddingHorizontal: 22, minHeight: 48, borderRadius: 12, justifyContent: 'center' },
  primaryText: { color: C.bg, fontSize: 16, fontWeight: '800' },
  secondary: { borderWidth: 1, borderColor: C.border, paddingHorizontal: 22, minHeight: 48, borderRadius: 12, justifyContent: 'center' },
  secondaryText: { color: C.text, fontSize: 16, fontWeight: '600' },
  stats: { flexDirection: 'row', gap: 12, marginTop: 28 },
  stat: { flex: 1, backgroundColor: C.surface, borderRadius: 14, borderWidth: 1, borderColor: C.border, padding: 18, gap: 6 },
  statValue: { color: C.text, fontSize: 26, fontWeight: '800', fontVariant: ['tabular-nums'] },
  section: { paddingVertical: 40, gap: 16, borderTopWidth: 1, borderColor: C.border },
  steps: { gap: 12 },
  step: { backgroundColor: C.surface, borderRadius: 14, borderWidth: 1, borderColor: C.border, padding: 18, gap: 8 },
  stepNumber: { color: C.accent, fontSize: 13, fontWeight: '800', width: 28, height: 28, lineHeight: 28, textAlign: 'center', borderRadius: 14, backgroundColor: C.surfaceAlt },
  code: { backgroundColor: C.bg, borderRadius: 8, padding: 10, color: C.muted, marginTop: 'auto' },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderColor: C.border, backgroundColor: C.surface, borderRadius: 999, paddingHorizontal: 14, minHeight: 38 },
  chipActive: { backgroundColor: C.text, borderColor: C.text },
  chipText: { color: C.text, fontSize: 14, fontWeight: '600' },
  chipHint: { color: C.faint, fontSize: 12 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  showcase: { gap: 28, marginTop: 8 },
  phone: { borderRadius: 40, overflow: 'hidden', borderWidth: 9, borderColor: '#2a2f3a', backgroundColor: '#000' },
  panel: { gap: 16 },
  card: { backgroundColor: C.surface, borderRadius: 14, borderWidth: 1, borderColor: C.border, padding: 18, gap: 10 },
  cardTitle: { color: C.text, fontSize: 16, fontWeight: '700' },
  inputs: { flexDirection: 'row', gap: 16, alignItems: 'flex-start' },
  swatch: { width: 52, height: 52, borderRadius: 12, borderWidth: 1, borderColor: C.border },
  tagOn: { color: C.bg, backgroundColor: C.ok, fontSize: 12, fontWeight: '700', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, overflow: 'hidden' },
  tagOff: { color: C.faint, borderWidth: 1, borderColor: C.border, fontSize: 12, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  dnaRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  dnaLabel: { color: C.muted, fontSize: 12, width: 92 },
  dnaTrack: { flex: 1, height: 8, borderRadius: 4, backgroundColor: C.surfaceAlt, overflow: 'hidden' },
  dnaMid: { position: 'absolute', left: '50%', top: 0, bottom: 0, width: 1, backgroundColor: C.faint },
  dnaFill: { height: 8, borderRadius: 4, backgroundColor: C.accent },
  dnaValue: { fontFamily: mono, color: C.muted, fontSize: 11, width: 34, textAlign: 'right' },
  choice: { flexDirection: 'row', gap: 12, paddingVertical: 8, borderTopWidth: 1, borderColor: C.border },
  choiceLabel: { color: C.faint, fontSize: 12, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.6, width: 96, paddingTop: 2 },
  choiceValue: { color: C.text, fontSize: 15, fontWeight: '700' },
  inputRow: { flexDirection: 'row', gap: 8 },
  input: { flex: 1, minHeight: 44, borderRadius: 10, backgroundColor: C.bg, borderWidth: 1, borderColor: C.border, color: C.text, paddingHorizontal: 12, fontSize: 15 },
  send: { minHeight: 44, paddingHorizontal: 18, borderRadius: 10, backgroundColor: C.surfaceAlt, borderWidth: 1, borderColor: C.border, justifyContent: 'center' },
  sendText: { color: C.text, fontWeight: '700', fontSize: 15 },
  table: { borderWidth: 1, borderColor: C.border, borderRadius: 14, overflow: 'hidden', flex: 1 },
  tr: { flexDirection: 'row', borderBottomWidth: 1, borderColor: C.border },
  th: { flex: 1, minWidth: 150, padding: 12, color: C.text, fontWeight: '700', fontSize: 14, backgroundColor: C.surface },
  td: { flex: 1, minWidth: 150, padding: 12 },
  tdFirst: { flex: 0, minWidth: 120, width: 120 },
  footer: { borderTopWidth: 1, borderColor: C.border, paddingTop: 24, gap: 8 },
});
