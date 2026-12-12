import { useCallback, useMemo, useRef, useState } from 'react';
import { Image, Linking, ScrollView, View } from 'react-native';
import {
  AppgenomeProvider,
  Banner,
  BRAND_PROMPT,
  brandFromJson,
  type BrandJson,
  Button,
  Card,
  Chip,
  Icon,
  Link,
  parseBrandJson,
  ProgressLine,
  Row,
  ScreenTitle,
  SectionHeader,
  StepIndicator,
  TextField,
  Txt,
  useTheme,
} from '../../../src/ui';
import { Illustration } from '../art';
import { friendlyErrors, sampleBrand, SAMPLES, type Sample } from '../brands';
import { ADD_IMAGE, layoutOf } from '../look';
import { CheckMark, Screen } from '../parts';
import { useTodo } from '../store';
import { canPickFiles, chooseImage, copyText, useDropZone } from '../web-file';

const STEPS = 3;

/**
 * Make it yours: a logo in, a brand JSON out of Claude, the whole app restyled.
 * First run shows it full screen; Settings opens it again.
 */
export const MakeItYours = ({ firstRun, onDone }: { firstRun: boolean; onDone: (applied: BrandJson | null) => void }) => {
  const [step, setStep] = useState(0);
  return (
    <Screen>
      <StepIndicator step={step} count={STEPS} />
      {step === 0 ? <LogoStep firstRun={firstRun} onNext={() => setStep(1)} onSkip={() => onDone(null)} /> : null}
      {step === 1 ? <PromptStep onNext={() => setStep(2)} onBack={() => setStep(0)} /> : null}
      {step === 2 ? <PasteStep onBack={() => setStep(1)} onApplied={onDone} /> : null}
    </Screen>
  );
};

/* ------------------------------ Step 1 ------------------------------ */

const LogoStep = ({ firstRun, onNext, onSkip }: { firstRun: boolean; onNext: () => void; onSkip: () => void }) => {
  const theme = useTheme();
  const { logo, setLogo } = useTodo();
  const [name, setName] = useState<string | null>(null);
  const zone = useRef<View>(null);
  const take = useCallback(
    (uri: string, file: string) => {
      setLogo(uri);
      setName(file);
    },
    [setLogo],
  );
  const over = useDropZone(zone, take);
  const size = layoutOf(theme);
  return (
    <View style={{ gap: theme.ui.space.section }}>
      <ScreenTitle overline={firstRun ? 'Welcome' : 'Your look'} title="Make it yours" />
      <Txt muted>Start with your logo. Claude reads it and picks the colours, type and feel for the whole app.</Txt>
      {canPickFiles ? (
        <View
          ref={zone}
          accessibilityLabel="Drop your logo here"
          style={{
            minHeight: size.dropZone,
            borderRadius: theme.shape.surface,
            borderWidth: theme.ui.track.line,
            borderStyle: 'dashed',
            borderColor: over ? theme.colors.accent : theme.system.border.strong,
            backgroundColor: over ? theme.colors.accentSoft : theme.colors.surface,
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
            <Icon name={ADD_IMAGE} size="xl" color={theme.colors.accentText} />
          )}
          <Txt variant="headline" style={{ textAlign: 'center' }}>{logo ? name ?? 'Your logo' : over ? 'Let go to add it' : 'Drop your logo here'}</Txt>
          {/* One primary per step: choosing the logo until there is one, then Next. */}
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
      <Button label="Next" kind={logo || !canPickFiles ? 'primary' : 'secondary'} onPress={onNext} />
      {firstRun ? <Button label="Skip, keep it plain" kind="ghost" onPress={onSkip} /> : null}
    </View>
  );
};

/* ------------------------------ Step 2 ------------------------------ */

const HOW = [
  'Open Claude at claude.ai.',
  'Attach your logo. A photo of your place helps too.',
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
                backgroundColor: theme.colors.accentSoft,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Txt variant="headline" color={theme.colors.accentText}>{String(i + 1)}</Txt>
            </View>
            <Txt style={{ flex: 1 }}>{line}</Txt>
          </Row>
        ))}
        <Link onPress={() => void Linking.openURL('https://claude.ai')}>Open claude.ai</Link>
      </Card>

      <View style={{ gap: theme.ui.space.tight }}>
        <Txt variant="label">The prompt</Txt>
        <View style={{ borderRadius: theme.shape.field, backgroundColor: theme.colors.surfaceAlt, overflow: 'hidden' }}>
          <ScrollView style={{ maxHeight: layoutOf(theme).promptHeight }} contentContainerStyle={{ padding: theme.ui.space.stack }}>
            <Txt variant="caption" color={theme.colors.text}>{BRAND_PROMPT}</Txt>
          </ScrollView>
        </View>
        <Button
          label={copied === 'yes' ? 'Copied' : copied === 'failed' ? 'Select it and copy by hand' : 'Copy the prompt'}
          kind="secondary"
          onPress={() => void copyText(BRAND_PROMPT).then((ok) => setCopied(ok ? 'yes' : 'failed'))}
        />
      </View>

      <Button label="I have the reply" onPress={onNext} />
      <Button label="Back" kind="ghost" onPress={onBack} />
    </View>
  );
};

/* ------------------------------ Step 3 ------------------------------ */

/** A small piece of the app under a brand that is not applied yet. */
const Preview = ({ brand }: { brand: BrandJson }) => {
  const spec = useMemo(() => brandFromJson(brand), [brand]);
  return (
    <AppgenomeProvider brand={spec}>
      <PreviewBody brand={brand} />
    </AppgenomeProvider>
  );
};

const PreviewBody = ({ brand }: { brand: BrandJson }) => {
  const theme = useTheme();
  return (
    <View style={{ backgroundColor: theme.colors.bg, borderRadius: theme.shape.surface, padding: theme.ui.space.inset, gap: theme.ui.space.stack }}>
      <Txt variant="title">{brand.name}</Txt>
      {brand.tagline ? <Txt variant="caption">{brand.tagline}</Txt> : null}
      <Card>
        <Row>
          <CheckMark done label="Done: Plan the week" onPress={() => undefined} />
          <Txt style={{ flex: 1 }}>Plan the week</Txt>
        </Row>
        <Row>
          <CheckMark done={false} label="To do: Call the dentist" onPress={() => undefined} />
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
  const spec = useMemo(() => brandFromJson(brand), [brand]);
  return (
    <AppgenomeProvider brand={spec}>
      <SampleBody brand={brand} mood={sample.mood} onPick={onPick} />
    </AppgenomeProvider>
  );
};

const SampleBody = ({ brand, mood, onPick }: { brand: BrandJson; mood: string; onPick: () => void }) => {
  const theme = useTheme();
  return (
    <Card tone="soft" onPress={onPick} accessibilityLabel={`Use the ${mood.toLowerCase()} sample`}>
      <Txt variant="label" color={theme.colors.accentText}>{mood}</Txt>
      <Txt variant="title">{brand.name}</Txt>
      {brand.tagline ? <Txt variant="caption" color={theme.colors.text}>{brand.tagline}</Txt> : null}
    </Card>
  );
};

const PasteStep = ({ onBack, onApplied }: { onBack: () => void; onApplied: (b: BrandJson) => void }) => {
  const theme = useTheme();
  const { applyBrand } = useTodo();
  const [text, setText] = useState('');
  const result = useMemo(() => (text.trim() ? parseBrandJson(text) : null), [text]);
  const errors = result && !result.ok ? friendlyErrors(result.errors) : [];
  const use = (brand: BrandJson) => {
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
        error={errors.length > 0 ? errors.join(' ') : undefined}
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
