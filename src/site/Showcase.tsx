import { useEffect, useMemo, useState } from 'react';
import { Image, StyleSheet, TextInput, useWindowDimensions, View, type ImageSourcePropType } from 'react-native';
import { findFont } from '../engine/catalog';
import type { AppSpec } from '../engine/spec';
import { DESIGN_CATALOG, designFromJson, parseDesignBrandJson, type DesignBrand } from '../library/brand-json';
import { skeletonBrand } from '../domain/fitness/brand';
import { TodoDemo } from '../../examples/todo/Demo';
import { Btn, Eyebrow, Link, MONO, Panel, Pill, PlatformRail, T, usePreviewPlatform, useSiteSheet, type SiteColors } from './chrome';
import { PLATFORM_LABEL } from '../engine/platform';
import type { Theme } from '../runtime/theme';
import { EXAMPLES, exampleById, exampleSpec, TODO_COMPONENTS } from './examples';
import { Network } from './Network';

/** The fourth input: no brand at all. */
const SKELETON = 'skeleton';

/** A device mock-up: an iPhone-sized screen (width in body-text ems) in the library's raised surface. */
const PHONE_EMS = 22.5;
const PHONE_RATIO = 2.05;
/** react-native-web renders this as data-design-scope: the phone counts as its own screen. */
const PHONE_SCOPE = { dataSet: { designScope: 'showcase' } };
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

const jsonText = (id: string) => {
  const e = exampleById(id);
  return e ? `${JSON.stringify(e.brand, null, 2)}\n` : '';
};

/**
 * Brand JSON in, app out. One todo app, three brands: each card is the JSON an
 * AI model wrote from the logo beside it, or nothing (the grey skeleton). The
 * app is generated in the browser from the JSON shown, so editing it changes
 * the app; the screens and logic are the same for every brand. The network
 * (tokens and rules) stays hidden until asked for.
 */
export const Showcase = ({ onOpenDocs }: { onOpenDocs: (page: string) => void }) => {
  const { C, theme, s } = useSiteSheet(sheet);
  const sp = theme.ui.space;
  const em = theme.type.body.fontSize ?? 0;
  const { width } = useWindowDimensions();
  const wide = width >= em * WIDE_EMS;
  const [id, setId] = useState<string>(EXAMPLES[0]!.id);
  const [texts, setTexts] = useState<Record<string, string>>(() => Object.fromEntries([...EXAMPLES.map((e) => e.id), SKELETON].map((x) => [x, jsonText(x)])));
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
    if (text.trim() === '') return { spec: skeletonBrand(), brand: null as DesignBrand | null, errors: [] as string[] };
    const parsed = parseDesignBrandJson(text);
    if (!parsed.ok) return { spec: null, brand: null, errors: parsed.errors };
    return { spec: designFromJson(parsed.brand), brand: parsed.brand, errors: [] };
  }, [text]);
  const [lastGood, setLastGood] = useState<{ spec: AppSpec; brand: DesignBrand | null }>(() => ({ spec: exampleSpec(EXAMPLES[0]!), brand: EXAMPLES[0]!.brand }));
  useEffect(() => {
    if (result.spec) setLastGood({ spec: result.spec, brand: result.brand });
  }, [result.spec, result.brand]);

  const generated = result.spec ?? lastGood.spec;
  const shownBrand = result.spec ? result.brand : lastGood.brand;
  const spec = tuned[id] ?? generated;
  const example = exampleById(id);
  const logo = example ? example.logo : NO_IMAGE;
  const edited = texts[id] !== jsonText(id);
  // Beside the phone the marks take a column; on a narrow screen they sit above it.
  const PHONE_W = em * PHONE_EMS;
  const narrow = width - sp.gutter * 2 < PHONE_W + theme.ui.hit + sp.stack;
  const phoneW = Math.min(PHONE_W, width - sp.gutter * 2 - (narrow ? 0 : theme.ui.hit + sp.stack));

  const pick = (next: string) => {
    setId(next);
    const e = exampleById(next);
    setLastGood(e ? { spec: exampleSpec(e), brand: e.brand } : { spec: skeletonBrand(), brand: null });
  };
  const setText = (value: string) => {
    setTexts((all) => ({ ...all, [id]: value }));
    setTuned((all) => ({ ...all, [id]: undefined }));
  };

  return (
    <View style={{ gap: sp.gutter }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: sp.stack }}>
        {EXAMPLES.map((e) => (
          <InputCard key={e.id} name={e.brand.name} logo={e.logo} active={e.id === id} onPress={() => pick(e.id)} />
        ))}
        <InputCard name="No brand: skeleton" active={id === SKELETON} onPress={() => pick(SKELETON)} />
      </View>

      <View style={[{ gap: sp.gutter, alignItems: 'flex-start' }, wide && { flexDirection: 'row' }]}>
        {/* The phone is its own app: the design check counts its screen apart from the page's. */}
        {/* Narrow screens: the marks go above the phone so the phone keeps the width. */}
        <View style={{ flexDirection: narrow ? 'column' : 'row', gap: sp.stack, alignSelf: narrow ? 'stretch' : 'auto' }}>
        <PlatformRail row={narrow} />
        <View {...PHONE_SCOPE} style={[s.phone, { width: phoneW, height: Math.round(phoneW * PHONE_RATIO) }]}>
          <TodoDemo key={`${id}:${spec.fingerprint}:${platform}`} brand={shownBrand} spec={spec} platform={platform} logo={example ? logo : undefined} />
        </View>
        </View>

        <View style={{ flex: 1, gap: sp.inset, minWidth: em * FACTS_EMS }}>
          <Eyebrow>What the engine decided</Eyebrow>
          <T role="title" bold>{spec.brand.name}</T>
          {spec.brand.tagline ? <T muted>{spec.brand.tagline}</T> : null}
          <View style={{ gap: sp.inline }}>
            {[...facts(spec), ['Shown as', PLATFORM_LABEL[platform]] as [string, string]].map(([k, v]) => (
              <View key={k} style={s.fact}>
                <T role="caption" faint style={{ width: em * FACT_KEY_EMS }}>{k}</T>
                <T role="caption" style={{ flex: 1 }}>{v}</T>
              </View>
            ))}
          </View>
          <T role="caption" muted>None of this is in the app code: it comes from the brand file.</T>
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
            <Eyebrow>{example ? `${id}.json` : 'Your brand JSON'}</Eyebrow>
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
                <T key={e} role="micro" mono color={C.bad}>{e}</T>
              ))}
            </View>
          ) : (
            <T role="micro" faint>{text.trim() === '' ? 'No brand: neutral grey skeleton, structure and logic only.' : 'Valid. The app is generated from this JSON in your browser.'}</T>
          )}
          <Link label="Get this JSON from an AI model →" onPress={() => onOpenDocs('docs/generate')} />
        </View>

      ) : null}

      {network ? (
        <Panel>
          <T role="headline" bold>{`How ${spec.brand.name} is wired`}</T>
          <T role="caption" muted>{`Inputs on the left, the tokens they move, then the components that read them: only the ${TODO_COMPONENTS.length} components this app uses. Every link is found by experiment, not drawn by hand.`}</T>
          <Network spec={spec} onChange={(next) => setTuned((all) => ({ ...all, [id]: next }))} logo={example ? logo : undefined} used={TODO_COMPONENTS} />
        </Panel>
      ) : null}
    </View>
  );
};

const facts = (spec: AppSpec): [string, string][] => [
  ['Type', findFont(DESIGN_CATALOG, spec.tokens.font)?.label ?? spec.tokens.font],
  ['Spacing', spec.tokens.density],
  ['Shape', spec.tokens.shape],
  ['Depth', spec.tokens.elevation],
  ['Motion', spec.tokens.motion],
  ['Light or dark', spec.brand.scheme],
  // Brand facts beyond the look: shown only when the brand file sets them.
  ...((spec.brand.accent ?? spec.brand.secondary) ? [['Second colour', (spec.brand.accent ?? spec.brand.secondary)!] as [string, string]] : []),
  ...(spec.tokens.contrast ? [['Contrast', `WCAG ${spec.tokens.contrast}`] as [string, string]] : []),
  ...(spec.tokens.minText ? [['Smallest text', `${spec.tokens.minText} px`] as [string, string]] : []),
  ...(spec.brand.locale ? [['Language', `${spec.brand.locale}${spec.tokens.direction === 'rtl' ? ', right to left' : ''}`] as [string, string]] : []),
  ...(spec.brand.voice ? [['Voice', spec.brand.voice] as [string, string]] : []),
];

const InputCard = ({ name, logo, active, onPress }: { name: string; logo?: ImageSourcePropType; active: boolean; onPress: () => void }) => {
  const { theme, s } = useSiteSheet(sheet);
  const sp = theme.ui.space;
  return (
  <View style={[s.input, active && s.inputOn]}>
    <View style={{ flexDirection: 'row', gap: sp.stack }}>
      {/* Thumbnails beside the brand's name: decoration, hidden from screen readers (rule image-alt). */}
      {logo ? <Image source={logo} style={s.logo} accessibilityIgnoresInvertColors aria-hidden /> : <View style={[s.logo, s.blank]} />}
    </View>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: sp.inline }}>
      <T role="caption" bold>{name}</T>
      <Pill label={active ? 'Showing' : 'Show app'} active={active} onPress={onPress} />
    </View>
  </View>
  );
};

const sheet = (C: SiteColors, t: Theme) =>
  StyleSheet.create({
  phone: { ...t.surface(3), borderRadius: t.shape.surface, overflow: 'hidden', alignSelf: 'center' },
  fact: { flexDirection: 'row', borderBottomWidth: t.system.border.width, borderBottomColor: C.border, paddingVertical: t.ui.space.inline },
  input: { backgroundColor: C.panel, borderRadius: t.shape.surface, borderWidth: t.system.border.width, borderColor: C.border, padding: t.ui.space.inset, gap: t.ui.space.stack, minWidth: (t.type.body.fontSize ?? 0) * CARD_EMS, flexGrow: 1 },
  inputOn: { borderColor: C.accent },
  logo: { width: t.ui.brandmark, height: t.ui.brandmark, borderRadius: t.shape.surface, backgroundColor: C.panelAlt },
  blank: { borderWidth: t.system.border.width, borderStyle: 'dashed', borderColor: C.faint },
  // Body size, not caption: iOS zooms into any input under 16 px (rule input-font-16).
  editor: { fontFamily: MONO, fontSize: t.type.body.fontSize, color: C.text, backgroundColor: C.panel, borderWidth: t.system.border.width, borderColor: C.border, borderRadius: t.shape.surface, padding: t.ui.space.stack, textAlignVertical: 'top' },
  errors: { gap: t.ui.space.tight, padding: t.ui.space.stack, borderRadius: t.shape.field, backgroundColor: C.panelAlt, borderWidth: t.system.border.width, borderColor: C.bad },
});
