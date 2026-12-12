import { useState } from 'react';
import { Image, StyleSheet, useWindowDimensions, View } from 'react-native';
import { APPS } from '../apps';
import { fitnessCatalog } from '../domain/fitness/catalog';
import { findFont, findNav, findScreen } from '../engine/catalog';
import type { AppSpec } from '../engine/spec';
import { AppRuntime } from '../runtime/AppRuntime';
import { Btn, C, Panel, Pill, T } from './chrome';
import { Network } from './Network';

/** The three demo gyms that differ most from each other (pairwise phenotype distance ≥ 0.48). */
export const SHOWCASE = ['corner-gym', 'bloom-studio', 'apex-lab'] as const;

const PHONE_W = 360;
const PHONE_RATIO = 2.05;
const LOGO = 72;

/**
 * Three logos in, three apps out. Each app is live; the network behind it is
 * hidden until asked for, and only there do tokens and rules show.
 */
export const Showcase = () => {
  const { width } = useWindowDimensions();
  const wide = width >= 980;
  const [specs, setSpecs] = useState<Record<string, AppSpec>>(() => Object.fromEntries(SHOWCASE.map((id) => [id, APPS[id]!.spec])));
  const [id, setId] = useState<string>(SHOWCASE[0]);
  const [network, setNetwork] = useState(false);
  const entry = APPS[id]!;
  const spec = specs[id]!;
  const phoneW = Math.min(PHONE_W, width - 48);
  const changed = spec !== entry.spec;
  return (
    <View style={{ gap: 24 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
        {SHOWCASE.map((x) => (
          <InputCard key={x} id={x} spec={specs[x]!} active={x === id} onPress={() => setId(x)} />
        ))}
      </View>

      <View style={[{ gap: 32, alignItems: 'flex-start' }, wide && { flexDirection: 'row' }]}>
        <View style={[s.phone, { width: phoneW, height: Math.round(phoneW * PHONE_RATIO) }]}>
          <AppRuntime key={id} spec={spec} logo={entry.logo} photo={entry.photo} />
        </View>
        <View style={{ flex: 1, gap: 16, minWidth: 280 }}>
          <T size={13} faint bold style={{ letterSpacing: 1.2, textTransform: 'uppercase' }}>Generated from the logo and photo</T>
          <T size={26} bold>{spec.brand.name}</T>
          <T muted>{spec.brand.tagline}</T>
          <View style={{ gap: 8 }}>
            {facts(spec).map(([k, v]) => (
              <View key={k} style={s.fact}>
                <T size={14} faint style={{ width: 120 }}>{k}</T>
                <T size={14} style={{ flex: 1 }}>{v}</T>
              </View>
            ))}
          </View>
          <T size={14} muted>Same features and business logic in all three. The navigation, which screens exist, their layout, type, colour, components and motion all come from the brand. The app is live: tap through it.</T>
          <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
            <Btn label={network ? 'Hide the network' : 'Show the network'} onPress={() => setNetwork((n) => !n)} />
            {changed ? <Btn kind="ghost" label="Reset" onPress={() => setSpecs((all) => ({ ...all, [id]: entry.spec }))} /> : null}
          </View>
        </View>
      </View>

      {network ? (
        <Panel>
          <T size={20} bold>{`How ${spec.brand.name} is wired`}</T>
          <T size={14} muted>Inputs on the left, the tokens they move, then the components that read them. Every link is found by experiment, not drawn by hand.</T>
          <Network spec={spec} onChange={(next) => setSpecs((all) => ({ ...all, [id]: next }))} logo={entry.logo} photo={entry.photo} />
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

const InputCard = ({ id, spec, active, onPress }: { id: string; spec: AppSpec; active: boolean; onPress: () => void }) => (
  <View style={[s.input, active && s.inputOn]}>
    <View style={{ flexDirection: 'row', gap: 10 }}>
      <Image source={APPS[id]!.logo} style={s.logo} accessibilityIgnoresInvertColors />
      <Image source={APPS[id]!.photo} style={[s.logo, { width: LOGO * 1.4 }]} accessibilityIgnoresInvertColors />
    </View>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
      <T size={14} bold>{spec.brand.name}</T>
      <Pill label={active ? 'Showing' : 'Show app'} active={active} onPress={onPress} />
    </View>
  </View>
);

const s = StyleSheet.create({
  phone: { borderRadius: 44, overflow: 'hidden', borderWidth: 10, borderColor: '#262b36', backgroundColor: '#000', alignSelf: 'center' },
  fact: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: C.border, paddingVertical: 6 },
  input: { backgroundColor: C.panel, borderRadius: 16, borderWidth: 1, borderColor: C.border, padding: 14, gap: 12, minWidth: 250, flexGrow: 1 },
  inputOn: { borderColor: C.accent },
  logo: { width: LOGO, height: LOGO, borderRadius: 12, backgroundColor: C.panelAlt },
});
