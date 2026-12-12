import { useEffect, useMemo, useState } from 'react';
import { Image, StyleSheet, TextInput, useWindowDimensions, View, type ImageSourcePropType } from 'react-native';
import { APPS } from '../apps';
import { fitnessCatalog } from '../domain/fitness/catalog';
import { findFont, findNav, findScreen } from '../engine/catalog';
import type { AppSpec } from '../engine/spec';
import { brandFromJson, parseBrandJson, skeletonBrand } from '../library/brand-json';
import { AppRuntime } from '../runtime/AppRuntime';
import { Btn, Eyebrow, Link, MONO, Panel, Pill, PlatformRail, T, usePreviewPlatform, useSiteSheet, type SiteColors } from './chrome';
import { PLATFORM_LABEL } from '../engine/platform';
import type { Theme } from '../runtime/theme';
import { BRAND_FILES, generateFleet, othersBefore } from './fleet';
import { Network } from './Network';

/** The three demo gyms that differ most from each other (pairwise phenotype distance ≥ 0.48). */
export const SHOWCASE = ['corner-gym', 'bloom-studio', 'apex-lab'] as const;
/** The fourth input: no brand at all. */
const SKELETON = 'skeleton';

/** A device mock-up: an iPhone-sized frame with its bezel and corner. */
const PHONE_W = 360;
const PHONE_RATIO = 2.05;
/** react-native-web renders this as data-design-scope: the phone counts as its own screen. */
const PHONE_SCOPE = { dataSet: { designScope: 'showcase' } };
const PHONE_BEZEL = 10;
const PHONE_CORNER = 44;
const LOGO = 64;
const PHOTO_ASPECT = 1.4;
/** Widths in body-text lines. */
const WIDE_EMS = 70;
/** The brand file editor's widest. */
const EDITOR_WIDE_EMS = 44;
const EDITOR_ROWS = 20;
const FACTS_EMS = 16;
const FACT_KEY_EMS = 7;
const CARD_EMS = 14;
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
  const { C, theme, s } = useSiteSheet(sheet);
  const sp = theme.ui.space;
  const em = theme.type.body.fontSize ?? 0;
  const { width } = useWindowDimensions();
  const wide = width >= em * WIDE_EMS;
  const fleet = useMemo(() => generateFleet(), []);
  const [id, setId] = useState<string>(SHOWCASE[0]);
  const [texts, setTexts] = useState<Record<string, string>>(() => Object.fromEntries([...SHOWCASE, SKELETON].map((x) => [x, jsonText(x)])));
  const [typed, setTyped] = useState(texts);
  const [tuned, setTuned] = useState<Record<string, AppSpec | undefined>>({});
  const [network, setNetwork] = useState(false);
  const [editing, setEditing] = useState(false);
  const platform = usePreviewPlatform();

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
  // Leaves room for the platform marks beside the phone.
  const phoneW = Math.min(PHONE_W, width - sp.gutter * 2 - theme.ui.hit - sp.stack);

  const pick = (next: string) => {
    setId(next);
    setLastGood(next === SKELETON ? skeletonBrand() : fleet[next]!);
  };
  const setText = (value: string) => {
    setTexts((all) => ({ ...all, [id]: value }));
    setTuned((all) => ({ ...all, [id]: undefined }));
  };

  return (
    <View style={{ gap: sp.gutter }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: sp.stack }}>
        {SHOWCASE.map((x) => (
          <InputCard key={x} name={BRAND_FILES[x]!.name} logo={APPS[x]!.logo} photo={APPS[x]!.photo} active={x === id} onPress={() => pick(x)} />
        ))}
        <InputCard name="No brand: skeleton" active={id === SKELETON} onPress={() => pick(SKELETON)} />
      </View>

      <View style={[{ gap: sp.gutter, alignItems: 'flex-start' }, wide && { flexDirection: 'row' }]}>
        {/* The phone is its own app: the design check counts its screen apart from the page's. */}
        <View style={{ flexDirection: 'row', gap: sp.stack }}>
        <PlatformRail />
        <View {...PHONE_SCOPE} style={[s.phone, { width: phoneW, height: Math.round(phoneW * PHONE_RATIO) }]}>
          <AppRuntime key={`${id}:${spec.fingerprint}:${platform}`} spec={spec} platform={platform} logo={logo} photo={photo} />
        </View>
        </View>

        <View style={{ flex: 1, gap: sp.inset, minWidth: em * FACTS_EMS }}>
          <Eyebrow>What the engine decided</Eyebrow>
          <T size={24} bold>{spec.brand.name}</T>
          {spec.brand.tagline ? <T muted>{spec.brand.tagline}</T> : null}
          <View style={{ gap: sp.inline }}>
            {[...facts(spec), ['Shown as', PLATFORM_LABEL[platform]] as [string, string]].map(([k, v]) => (
              <View key={k} style={s.fact}>
                <T size={14} faint style={{ width: em * FACT_KEY_EMS }}>{k}</T>
                <T size={14} style={{ flex: 1 }}>{v}</T>
              </View>
            ))}
          </View>
          <T size={14} muted>None of this is in the app code: it comes from the brand file.</T>
          <View style={{ flexDirection: 'row', gap: sp.stack, flexWrap: 'wrap' }}>
            <Btn label={editing ? 'Hide the brand file' : 'Edit the brand file'} onPress={() => setEditing((e) => !e)} />
            <Btn kind="ghost" label={network ? 'Hide how it is wired' : 'How it is wired'} onPress={() => setNetwork((n) => !n)} />
            {tuned[id] ? <Btn kind="ghost" label="Undo wiring changes" onPress={() => setTuned((all) => ({ ...all, [id]: undefined }))} /> : null}
          </View>
        </View>
      </View>

      {editing ? (
        <View style={{ gap: sp.stack, width: '100%', maxWidth: em * EDITOR_WIDE_EMS }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Eyebrow>{example ? `${id}/brand.json` : 'Your brand JSON'}</Eyebrow>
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
            style={[s.editor, { height: em * EDITOR_ROWS }]}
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

      ) : null}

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

const facts = (spec: AppSpec): [string, string][] => [
  ['Navigation', findNav(fitnessCatalog, spec.navigation.archetype)?.label ?? spec.navigation.archetype],
  ['Home screen', findScreen(fitnessCatalog, spec.screens.home?.archetype ?? '')?.label ?? '–'],
  ['Sections', `${spec.navigation.destinations.length}`],
  ['Type', findFont(fitnessCatalog, spec.tokens.font)?.label ?? spec.tokens.font],
  ['Feel', `${spec.tokens.density}, ${spec.tokens.shape}, ${spec.tokens.motion}`],
  ['Voice', spec.copy.tone],
];

const InputCard = ({ name, logo, photo, active, onPress }: { name: string; logo?: ImageSourcePropType; photo?: ImageSourcePropType; active: boolean; onPress: () => void }) => {
  const { theme, s } = useSiteSheet(sheet);
  const sp = theme.ui.space;
  return (
  <View style={[s.input, active && s.inputOn]}>
    <View style={{ flexDirection: 'row', gap: sp.stack }}>
      {/* Thumbnails beside the brand's name: decoration, hidden from screen readers (rule image-alt). */}
      {logo ? <Image source={logo} style={s.logo} accessibilityIgnoresInvertColors aria-hidden /> : <View style={[s.logo, s.blank]} />}
      {photo ? <Image source={photo} style={[s.logo, { width: LOGO * PHOTO_ASPECT }]} accessibilityIgnoresInvertColors aria-hidden /> : <View style={[s.logo, s.blank, { width: LOGO * PHOTO_ASPECT }]} />}
    </View>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: sp.inline }}>
      <T size={14} bold>{name}</T>
      <Pill label={active ? 'Showing' : 'Show app'} active={active} onPress={onPress} />
    </View>
  </View>
  );
};

const sheet = (C: SiteColors, t: Theme) =>
  StyleSheet.create({
  phone: { borderRadius: PHONE_CORNER, overflow: 'hidden', borderWidth: PHONE_BEZEL, borderColor: C.panelAlt, backgroundColor: C.bg, alignSelf: 'center' },
  fact: { flexDirection: 'row', borderBottomWidth: t.system.border.width, borderBottomColor: C.border, paddingVertical: t.ui.space.inline },
  input: { backgroundColor: C.panel, borderRadius: t.shape.surface, borderWidth: t.system.border.width, borderColor: C.border, padding: t.ui.space.inset, gap: t.ui.space.stack, minWidth: (t.type.body.fontSize ?? 0) * CARD_EMS, flexGrow: 1 },
  inputOn: { borderColor: C.accent },
  logo: { width: LOGO, height: LOGO, borderRadius: t.shape.surface, backgroundColor: C.panelAlt },
  blank: { borderWidth: t.system.border.width, borderStyle: 'dashed', borderColor: C.faint },
  // Body size, not caption: iOS zooms into any input under 16 px (rule input-font-16).
  editor: { fontFamily: MONO, fontSize: t.type.body.fontSize, color: C.text, backgroundColor: C.panel, borderWidth: t.system.border.width, borderColor: C.border, borderRadius: t.shape.surface, padding: t.ui.space.stack, textAlignVertical: 'top' },
  errors: { gap: t.ui.space.tight, padding: t.ui.space.stack, borderRadius: t.shape.field, backgroundColor: C.panelAlt, borderWidth: t.system.border.width, borderColor: C.bad },
});
