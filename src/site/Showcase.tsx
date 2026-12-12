import { useEffect, useMemo, useState } from 'react';
import { Image, StyleSheet, TextInput, useWindowDimensions, View, type ImageSourcePropType } from 'react-native';
import { APPS } from '../apps';
import { fitnessCatalog } from '../domain/fitness/catalog';
import { findFont, findNav, findScreen } from '../engine/catalog';
import type { AppSpec } from '../engine/spec';
import { brandFromJson, parseBrandJson, skeletonBrand } from '../library/brand-json';
import { AppRuntime } from '../runtime/AppRuntime';
import { Btn, C, Link, MONO, Panel, Pill, T } from './chrome';
import { BRAND_FILES, generateFleet, othersBefore } from './fleet';
import { Network } from './Network';

/** The three demo gyms that differ most from each other (pairwise phenotype distance ≥ 0.48). */
export const SHOWCASE = ['corner-gym', 'bloom-studio', 'apex-lab'] as const;
/** The fourth input: no brand at all. */
const SKELETON = 'skeleton';

const PHONE_W = 360;
const PHONE_RATIO = 2.05;
const LOGO = 64;
const TYPING_PAUSE_MS = 350;
const NO_IMAGE: ImageSourcePropType = { uri: '' };

const jsonText = (id: string) => (id === SKELETON ? '' : `${JSON.stringify(BRAND_FILES[id], null, 2)}\n`);

/**
 * Brand JSON in, app out. Each card is one input: the JSON an AI model wrote
 * from a logo and a photo, or nothing (the grey skeleton). The app is
 * generated in the browser from the JSON shown, so editing it changes the
 * app; the business logic underneath is the same for every one. The network
 * (tokens and rules) stays hidden until asked for.
 */
export const Showcase = ({ onOpenDocs }: { onOpenDocs: (page: string) => void }) => {
  const { width } = useWindowDimensions();
  const wide = width >= 1100;
  const fleet = useMemo(() => generateFleet(), []);
  const [id, setId] = useState<string>(SHOWCASE[0]);
  const [texts, setTexts] = useState<Record<string, string>>(() => Object.fromEntries([...SHOWCASE, SKELETON].map((x) => [x, jsonText(x)])));
  const [typed, setTyped] = useState(texts);
  const [tuned, setTuned] = useState<Record<string, AppSpec | undefined>>({});
  const [network, setNetwork] = useState(false);

  // Regenerate once typing pauses, not on every key.
  useEffect(() => {
    const t = setTimeout(() => setTyped(texts), TYPING_PAUSE_MS);
    return () => clearTimeout(t);
  }, [texts]);

  const text = typed[id] ?? '';
  const result = useMemo(() => {
    if (text.trim() === '') return { spec: skeletonBrand(), errors: [] as string[] };
    const parsed = parseBrandJson(text);
    if (!parsed.ok) return { spec: null, errors: parsed.errors };
    return { spec: brandFromJson(parsed.brand, id === SKELETON ? [] : othersBefore(fleet, id)), errors: [] };
  }, [text, id, fleet]);
  const [lastGood, setLastGood] = useState<AppSpec>(fleet[id]!);
  useEffect(() => {
    if (result.spec) setLastGood(result.spec);
  }, [result.spec]);

  const generated = result.spec ?? lastGood;
  const spec = tuned[id] ?? generated;
  const example = id !== SKELETON;
  const logo = example ? APPS[id]!.logo : NO_IMAGE;
  const photo = example ? APPS[id]!.photo : NO_IMAGE;
  const edited = texts[id] !== jsonText(id);
  const phoneW = Math.min(PHONE_W, width - 48);

  const pick = (next: string) => {
    setId(next);
    setLastGood(next === SKELETON ? skeletonBrand() : fleet[next]!);
  };
  const setText = (value: string) => {
    setTexts((all) => ({ ...all, [id]: value }));
    setTuned((all) => ({ ...all, [id]: undefined }));
  };

  return (
    <View style={{ gap: 24 }}>
      <Pipeline />

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
        {SHOWCASE.map((x) => (
          <InputCard key={x} name={BRAND_FILES[x]!.name} logo={APPS[x]!.logo} photo={APPS[x]!.photo} active={x === id} onPress={() => pick(x)} />
        ))}
        <InputCard name="No brand: skeleton" active={id === SKELETON} onPress={() => pick(SKELETON)} />
      </View>

      <View style={[{ gap: 24, alignItems: 'flex-start' }, wide && { flexDirection: 'row' }]}>
        <View style={{ gap: 10, width: wide ? 360 : '100%' }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <T size={13} faint bold style={s.caps}>{example ? `${id}/brand.json` : 'Your brand JSON'}</T>
            {edited ? <Link label="Reset" onPress={() => setText(jsonText(id))} /> : null}
          </View>
          <TextInput
            value={texts[id]}
            onChangeText={setText}
            multiline
            spellCheck={false}
            autoCapitalize="none"
            autoCorrect={false}
            placeholder={'Paste the JSON your AI model wrote.\nEmpty = the grey skeleton.'}
            placeholderTextColor={C.faint}
            accessibilityLabel="Brand JSON"
            style={[s.editor, { height: wide ? Math.round(phoneW * PHONE_RATIO) - 80 : 320 }]}
          />
          {result.errors.length ? (
            <View style={s.errors}>
              {result.errors.map((e) => (
                <T key={e} size={12} mono color={C.bad}>{e}</T>
              ))}
            </View>
          ) : (
            <T size={12} faint>{text.trim() === '' ? 'No brand: neutral grey skeleton, structure and logic only.' : 'Valid. The app is generated from this JSON in your browser.'}</T>
          )}
          <Link label="Get this JSON from an AI model →" onPress={() => onOpenDocs('docs/generate')} />
        </View>

        <View style={[s.phone, { width: phoneW, height: Math.round(phoneW * PHONE_RATIO) }]}>
          <AppRuntime key={`${id}:${spec.fingerprint}`} spec={spec} logo={logo} photo={photo} />
        </View>

        <View style={{ flex: 1, gap: 14, minWidth: 260 }}>
          <T size={13} faint bold style={s.caps}>What the engine decided</T>
          <T size={24} bold>{spec.brand.name}</T>
          {spec.brand.tagline ? <T muted>{spec.brand.tagline}</T> : null}
          <View style={{ gap: 6 }}>
            {facts(spec).map(([k, v]) => (
              <View key={k} style={s.fact}>
                <T size={14} faint style={{ width: 110 }}>{k}</T>
                <T size={14} style={{ flex: 1 }}>{v}</T>
              </View>
            ))}
          </View>
          <T size={14} muted>
            None of this is written in the app code. Change a number in the JSON (energy, density, the colour) and the navigation, screens, type and components are decided again.
          </T>
          <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
            <Btn label={network ? 'Hide the network' : 'Show the network'} onPress={() => setNetwork((n) => !n)} />
            {tuned[id] ? <Btn kind="ghost" label="Undo network changes" onPress={() => setTuned((all) => ({ ...all, [id]: undefined }))} /> : null}
          </View>
        </View>
      </View>

      {network ? (
        <Panel>
          <T size={20} bold>{`How ${spec.brand.name} is wired`}</T>
          <T size={14} muted>Inputs on the left, the tokens they move, then the components that read them. Every link is found by experiment, not drawn by hand.</T>
          <Network spec={spec} onChange={(next) => setTuned((all) => ({ ...all, [id]: next }))} logo={logo} photo={photo} />
        </Panel>
      ) : null}
    </View>
  );
};

/** Where things live: the brand is data, the design is the engine's, the logic is shared. */
const Pipeline = () => {
  const { width } = useWindowDimensions();
  const row = width >= 900;
  const steps: [string, string, string][] = [
    ['1 · Brand JSON', 'Per business', 'Name, colour, eight style numbers, kind of gym, features. An AI model writes it from a logo and a photo.'],
    ['2 · Engine', 'No design by hand', 'Picks navigation, screens, layout, type, tokens, component variants and motion, inside the rules.'],
    ['3 · App', 'Same logic for all', 'One business core (members, workouts, classes, bookings, sessions) drawn by the UI kit in the shape the engine chose.'],
  ];
  return (
    <View style={[{ gap: 10 }, row && { flexDirection: 'row', alignItems: 'stretch' }]}>
      {steps.map(([title, tag, body], i) => (
        <View key={title} style={[{ flexDirection: row ? 'row' : 'column', alignItems: row ? 'center' : 'stretch', gap: 10 }, row && { flex: 1 }]}>
          <View style={[s.step, row && { flex: 1 }]}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
              <T size={15} bold>{title}</T>
              <T size={12} faint>{tag}</T>
            </View>
            <T size={13} muted>{body}</T>
          </View>
          {i < steps.length - 1 ? <T size={18} faint style={{ textAlign: 'center' }}>{row ? '→' : '↓'}</T> : null}
        </View>
      ))}
    </View>
  );
};

const facts = (spec: AppSpec): [string, string][] => [
  ['Navigation', findNav(fitnessCatalog, spec.navigation.archetype)?.label ?? spec.navigation.archetype],
  ['Home screen', findScreen(fitnessCatalog, spec.screens.home?.archetype ?? '')?.label ?? '–'],
  ['Sections', `${spec.navigation.destinations.length}`],
  ['Type', findFont(fitnessCatalog, spec.tokens.font)?.label ?? spec.tokens.font],
  ['Feel', `${spec.tokens.density}, ${spec.tokens.shape}, ${spec.tokens.motion}`],
  ['Voice', spec.copy.tone],
];

const InputCard = ({ name, logo, photo, active, onPress }: { name: string; logo?: ImageSourcePropType; photo?: ImageSourcePropType; active: boolean; onPress: () => void }) => (
  <View style={[s.input, active && s.inputOn]}>
    <View style={{ flexDirection: 'row', gap: 10 }}>
      {logo ? <Image source={logo} style={s.logo} accessibilityIgnoresInvertColors /> : <View style={[s.logo, s.blank]} />}
      {photo ? <Image source={photo} style={[s.logo, { width: LOGO * 1.4 }]} accessibilityIgnoresInvertColors /> : <View style={[s.logo, s.blank, { width: LOGO * 1.4 }]} />}
    </View>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
      <T size={14} bold>{name}</T>
      <Pill label={active ? 'Showing' : 'Show app'} active={active} onPress={onPress} />
    </View>
  </View>
);

const s = StyleSheet.create({
  caps: { letterSpacing: 1.2, textTransform: 'uppercase' },
  phone: { borderRadius: 44, overflow: 'hidden', borderWidth: 10, borderColor: '#262b36', backgroundColor: '#000', alignSelf: 'center' },
  fact: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: C.border, paddingVertical: 6 },
  input: { backgroundColor: C.panel, borderRadius: 16, borderWidth: 1, borderColor: C.border, padding: 14, gap: 12, minWidth: 220, flexGrow: 1 },
  inputOn: { borderColor: C.accent },
  logo: { width: LOGO, height: LOGO, borderRadius: 12, backgroundColor: C.panelAlt },
  blank: { borderWidth: 1, borderStyle: 'dashed', borderColor: C.faint },
  editor: { fontFamily: MONO, fontSize: 12, lineHeight: 18, color: C.text, backgroundColor: C.panel, borderWidth: 1, borderColor: C.border, borderRadius: 12, padding: 12, textAlignVertical: 'top' },
  errors: { gap: 4, padding: 10, borderRadius: 10, backgroundColor: '#2a1418' },
  step: { backgroundColor: C.panel, borderRadius: 14, borderWidth: 1, borderColor: C.border, padding: 14, gap: 6 },
});
