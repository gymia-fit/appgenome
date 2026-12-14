import { useCallback, useMemo, useRef, useState } from 'react';
import { Image, Linking, ScrollView, View } from 'react-native';
import {
  AppgenomeProvider,
  Banner,
  brandFromLogoColours,
  Button,
  Card,
  Checkbox,
  Chip,
  DESIGN_BRAND_PROMPT,
  designFromJson,
  type DesignBrand,
  Icon,
  Link,
  type LogoPalette,
  parseDesignBrandJson,
  ProgressLine,
  Row,
  ScreenTitle,
  SectionHeader,
  StepIndicator,
  TextField,
  Txt,
  useTheme,
  appNameFromFile,
} from '../../../src/ui';
import { Illustration } from '../art';
import { friendlyErrors, sampleBrand, SAMPLES, type Sample } from '../brands';
import { ADD_IMAGE, layoutOf } from '../look';
import { Screen } from '../parts';
import { useTodo } from '../store';
import { canPickFiles, chooseImage, copyText, useDropZone } from '../web-file';

const STEPS = 3;

/**
 * Make it yours: drop a logo and the app takes its colours at once, live
 * behind the steps. Claude reading the whole logo (steps 2 and 3) is an
 * optional refinement. First run shows it full screen; Settings opens it again.
 */
export const MakeItYours = ({ firstRun, onDone }: { firstRun: boolean; onDone: (applied: DesignBrand | null) => void }) => {
  const [step, setStep] = useState(0);
  // Kept here, so going back from the Claude steps still shows the logo's colours.
  const [picked, setPicked] = useState<Picked | null>(null);
  return (
    <Screen>
      <StepIndicator step={step} count={STEPS} />
      {step === 0 ? <LogoStep firstRun={firstRun} picked={picked} onPicked={setPicked} onNext={() => setStep(1)} onDone={onDone} /> : null}
      {step === 1 ? <PromptStep onNext={() => setStep(2)} onBack={() => setStep(0)} /> : null}
      {step === 2 ? <PasteStep onBack={() => setStep(1)} onApplied={onDone} /> : null}
    </Screen>
  );
};

/* ------------------------------ Step 1 ------------------------------ */

/** What a dropped logo gave: its colours (or why there are none) and the name to show. */
type Picked = { file: string; name: string; palette: LogoPalette | null; error: string | null };

/** "harbour-tasks.png" -> "harbour-tasks": the name field starts from the file name. */
const withoutExtension = (file: string) => appNameFromFile(file) || file.replace(/\.[^.]+$/, '');

const Swatch = ({ colour, label }: { colour: string; label: string }) => {
  const theme = useTheme();
  return (
    <View style={{ alignItems: 'center', gap: theme.ui.space.hairline }}>
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={`${label} ${colour}`}
        style={{
          width: theme.ui.avatar.md,
          height: theme.ui.avatar.md,
          borderRadius: theme.shape.tile,
          backgroundColor: colour,
          borderWidth: theme.ui.track.thin,
          borderColor: theme.system.border.subtle,
        }}
      />
      <Txt variant="caption">{label}</Txt>
    </View>
  );
};

const LogoStep = ({
  firstRun,
  picked,
  onPicked,
  onNext,
  onDone,
}: {
  firstRun: boolean;
  picked: Picked | null;
  onPicked: (p: Picked) => void;
  onNext: () => void;
  onDone: (applied: DesignBrand | null) => void;
}) => {
  const theme = useTheme();
  const { logo, setLogo, readPalette, applyBrand, brand } = useTodo();
  const zone = useRef<View>(null);
  const restyle = useCallback(
    (name: string, palette: LogoPalette) => applyBrand(brandFromLogoColours({ name: name || 'My app', ...palette })),
    [applyBrand],
  );
  const take = useCallback(
    (uri: string, file: string) => {
      setLogo(uri);
      const name = withoutExtension(file).slice(0, NAME_MAX);
      onPicked({ file, name, palette: null, error: null });
      readPalette(uri).then(
        (palette) => {
          onPicked({ file, name, palette, error: null });
          // The whole app restyles now, behind these steps.
          restyle(name, palette);
        },
        (e: unknown) => onPicked({ file, name, palette: null, error: e instanceof Error ? e.message : 'Could not read the colours of this image.' }),
      );
    },
    [setLogo, onPicked, readPalette, restyle],
  );
  const rename = (name: string) => {
    if (!picked) return;
    onPicked({ ...picked, name });
    if (picked.palette) restyle(name, picked.palette);
  };
  const over = useDropZone(zone, take);
  const size = layoutOf(theme);
  const palette = picked?.palette ?? null;
  return (
    <View style={{ gap: theme.ui.space.section }}>
      <ScreenTitle overline={firstRun ? 'Welcome' : 'Your look'} title="Make it yours" />
      <Txt muted>Start with your logo. The app takes its colours straight away.</Txt>
      {canPickFiles ? (
        <View
          ref={zone}
          accessibilityLabel="Drop your logo here"
          style={{
            minHeight: size.dropZone,
            borderRadius: theme.shape.surface,
            borderWidth: theme.ui.track.line,
            borderStyle: 'dashed',
            borderColor: over ? theme.colors.brand : theme.system.border.strong,
            backgroundColor: over ? theme.colors.brandContainer : theme.colors.surface,
            alignItems: 'center',
            justifyContent: 'center',
            gap: theme.ui.space.stack,
            padding: theme.ui.space.inset,
          }}
        >
          {logo ? (
            <Image
              source={{ uri: logo }}
              accessibilityLabel="Your logo"
              resizeMode="contain"
              style={{ width: theme.ui.avatar.lg, height: theme.ui.avatar.lg, borderRadius: theme.shape.tile }}
            />
          ) : (
            <Icon name={ADD_IMAGE} size="xl" color={theme.colors.brandText} />
          )}
          <Txt variant="headline" style={{ textAlign: 'center' }}>{logo ? picked?.file ?? 'Your logo' : over ? 'Let go to add it' : 'Drop your logo here'}</Txt>
          <Button label={logo ? 'Choose another' : 'Choose a file'} kind={logo ? 'secondary' : 'primary'} onPress={() => chooseImage(take)} />
        </View>
      ) : (
        <>
          <View style={{ alignItems: 'center' }}>
            <Illustration kind="welcome" label="A logo becoming an app" />
          </View>
          <Banner tone="info" title="Pick your logo on the web" body="This demo can only open files in a browser. You can still paste a brand in step 3." />
        </>
      )}

      {picked?.error ? <Banner tone="danger" title="No colours from this file" body={picked.error} /> : null}

      {palette ? (
        <View style={{ gap: theme.ui.space.stack }}>
          <SectionHeader title="Colours from your logo" />
          <Row>
            <Swatch colour={palette.primary} label="Main" />
            {palette.secondary ? <Swatch colour={palette.secondary} label="Second" /> : null}
          </Row>
          <TextField label="App name" value={picked?.name ?? ''} onChangeText={rename} maxLength={NAME_MAX} autoCapitalize="words" />
          {/* One primary: these colours are already on; this keeps them. */}
          <Button label="Use these colours" onPress={() => onDone(brand)} />
          <Txt muted>Want it sharper? Let Claude read the whole logo.</Txt>
          <Button label="Fine-tune with Claude" kind="secondary" onPress={onNext} />
        </View>
      ) : (
        <Button label="Next" kind={!canPickFiles ? 'primary' : 'secondary'} onPress={onNext} />
      )}
      {firstRun && !palette ? <Button label="Skip, keep it plain" kind="ghost" onPress={() => onDone(null)} /> : null}
    </View>
  );
};

/** Longest app name the field takes (the brand JSON allows 30). */
const NAME_MAX = 30;

/* ------------------------------ Step 2 ------------------------------ */

const HOW = [
  'Open Claude at claude.ai.',
  'Attach your logo.',
  'Paste the prompt below and send it.',
  'Copy the whole reply. It starts with { and ends with }.',
];

const PromptStep = ({ onNext, onBack }: { onNext: () => void; onBack: () => void }) => {
  const theme = useTheme();
  const [copied, setCopied] = useState<'no' | 'yes' | 'failed'>('no');
  return (
    <View style={{ gap: theme.ui.space.section }}>
      <ScreenTitle overline="Step 2" title="Get your brand" />
      <Card>
        {HOW.map((line, i) => (
          <Row key={line} style={{ alignItems: 'flex-start' }}>
            <View
              style={{
                width: theme.ui.icon.xl,
                height: theme.ui.icon.xl,
                borderRadius: theme.ui.icon.xl / 2,
                backgroundColor: theme.colors.brandContainer,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Txt variant="headline" color={theme.colors.brandText}>{String(i + 1)}</Txt>
            </View>
            <Txt style={{ flex: 1 }}>{line}</Txt>
          </Row>
        ))}
        <Link onPress={() => void Linking.openURL('https://claude.ai')}>Open claude.ai</Link>
      </Card>

      <View style={{ gap: theme.ui.space.tight }}>
        <Txt variant="label">The prompt</Txt>
        <View style={{ borderRadius: theme.shape.field, backgroundColor: theme.colors.surfaceSunken, overflow: 'hidden' }}>
          <ScrollView style={{ maxHeight: layoutOf(theme).promptHeight }} contentContainerStyle={{ padding: theme.ui.space.stack }}>
            <Txt variant="caption" color={theme.colors.onSurface}>{DESIGN_BRAND_PROMPT}</Txt>
          </ScrollView>
        </View>
        <Button
          label={copied === 'yes' ? 'Copied' : copied === 'failed' ? 'Select it and copy by hand' : 'Copy the prompt'}
          kind="secondary"
          onPress={() => void copyText(DESIGN_BRAND_PROMPT).then((ok) => setCopied(ok ? 'yes' : 'failed'))}
        />
      </View>

      <Button label="I have the reply" onPress={onNext} />
      <Button label="Back" kind="ghost" onPress={onBack} />
    </View>
  );
};

/* ------------------------------ Step 3 ------------------------------ */

/** A small piece of the app under a brand that is not applied yet. */
const Preview = ({ brand }: { brand: DesignBrand }) => {
  const spec = useMemo(() => designFromJson(brand), [brand]);
  return (
    <AppgenomeProvider brand={spec}>
      <PreviewBody brand={brand} />
    </AppgenomeProvider>
  );
};

const PreviewBody = ({ brand }: { brand: DesignBrand }) => {
  const theme = useTheme();
  return (
    <View style={{ backgroundColor: theme.colors.bg, borderRadius: theme.shape.surface, padding: theme.ui.space.inset, gap: theme.ui.space.stack }}>
      <Txt variant="title">{brand.name}</Txt>
      {brand.tagline ? <Txt variant="caption">{brand.tagline}</Txt> : null}
      <Card>
        <Row>
          <Checkbox checked label="Done: Plan the week" onChange={() => undefined} labelHidden />
          <Txt style={{ flex: 1 }}>Plan the week</Txt>
        </Row>
        <Row>
          <Checkbox checked={false} label="To do: Call the dentist" onChange={() => undefined} labelHidden />
          <Txt style={{ flex: 1 }}>Call the dentist</Txt>
        </Row>
        <ProgressLine value={0.5} />
      </Card>
      <Row>
        <Chip label="Today" active />
        <Chip label="Upcoming" />
      </Row>
    </View>
  );
};

const SampleCard = ({ sample, onPick }: { sample: Sample; onPick: () => void }) => {
  const brand = useMemo(() => sampleBrand(sample), [sample]);
  const spec = useMemo(() => designFromJson(brand), [brand]);
  return (
    <AppgenomeProvider brand={spec}>
      <SampleBody brand={brand} mood={sample.mood} onPick={onPick} />
    </AppgenomeProvider>
  );
};

const SampleBody = ({ brand, mood, onPick }: { brand: DesignBrand; mood: string; onPick: () => void }) => {
  const theme = useTheme();
  return (
    <Card tone="soft" onPress={onPick} accessibilityLabel={`Use the ${mood.toLowerCase()} sample`}>
      <Txt variant="label" color={theme.colors.brandText}>{mood}</Txt>
      <Txt variant="title">{brand.name}</Txt>
      {brand.tagline ? <Txt variant="caption" color={theme.colors.onSurface}>{brand.tagline}</Txt> : null}
    </Card>
  );
};

const PasteStep = ({ onBack, onApplied }: { onBack: () => void; onApplied: (b: DesignBrand) => void }) => {
  const theme = useTheme();
  const { applyBrand } = useTodo();
  const [text, setText] = useState('');
  const result = useMemo(() => (text.trim() ? parseDesignBrandJson(text) : null), [text]);
  const errors = result && !result.ok ? friendlyErrors(result.errors) : [];
  const use = (brand: DesignBrand) => {
    applyBrand(brand);
    onApplied(brand);
  };
  const apply = () => {
    if (result?.ok) use(result.brand);
  };
  return (
    <View style={{ gap: theme.ui.space.section }}>
      <ScreenTitle overline="Step 3" title="Paste the reply" />
      <TextField
        label="Claude's reply"
        value={text}
        onChangeText={setText}
        placeholder="Paste it here"
        multiline
        error={errors}
      />
      {result?.ok ? (
        <View style={{ gap: theme.ui.space.tight }}>
          <Txt variant="label">How it will look</Txt>
          <Preview brand={result.brand} />
        </View>
      ) : null}
      <Button label="Use this look" onPress={apply} disabled={!result?.ok} />

      <SectionHeader title="No logo handy?" />
      <Txt muted>Try one of ours. Tap one to put it on.</Txt>
      {SAMPLES.map((s) => (
        <SampleCard key={s.id} sample={s} onPick={() => use(sampleBrand(s))} />
      ))}
      <Button label="Back" kind="ghost" onPress={onBack} />
    </View>
  );
};
