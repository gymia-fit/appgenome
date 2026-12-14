import { createContext, useContext, useEffect, useMemo, useState, type ComponentProps, type ReactNode } from 'react';
import { Linking, Platform, Pressable, ScrollView, useWindowDimensions, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { Button, Card, Chip, Tap, Txt } from '../archetypes/ui/primitives';
import { Icon } from '../archetypes/ui/kit';
import { DESIGN_CATALOG } from '../engine/design-catalog';
import { brandFromJson, BrandJsonSchema } from '../domain/fitness/brand';
import { AppgenomeProvider } from '../runtime/AppgenomeProvider';
import { themeFrom, type Theme } from '../runtime/theme';
import { ambientise } from '../engine/ambient';
import { personalise } from '../engine/personalise';
import { specFor } from '../engine/platform-spec';
import { logoSecond } from '../engine/logo';
import { useReduceMotion } from '../runtime/a11y';
import { AmbientProvider, useSiteAmbient } from './ambient';
import siteBrand from './brand.json';
import { shuffleLibrary } from '../library/engine';
import type { AppSpec } from '../engine/spec';
import { PLATFORM_LABEL, PLATFORMS, type DesignPlatform } from '../engine/platform';
import Svg, { Path } from 'react-native-svg';
import { Globe } from 'lucide-react-native';

/**
 * The website is an appgenome app too: its look comes from src/site/brand.json
 * through the same engine as the example apps. Nothing here picks a colour,
 * a size or a radius; it reads them from the site's theme. The site theme has
 * its own context so the brand previews nested inside a page never restyle
 * the page around them.
 */
export const SITE_SPEC = brandFromJson(BrandJsonSchema.parse(siteBrand));

const SiteThemeContext = createContext<Theme | null>(null);

/**
 * The platform the previews are drawn for (the marks at each preview's left): every
 * component preview and the showcase phone follow it. The site itself stays
 * a web page.
 */
const PreviewPlatformContext = createContext<{ os: DesignPlatform; setOs: (os: DesignPlatform) => void }>({ os: 'ios', setOs: () => undefined });
export const PreviewPlatformProvider = PreviewPlatformContext.Provider;
export const usePreviewPlatform = (): DesignPlatform => useContext(PreviewPlatformContext).os;
/** The preview platform and its setter: the network's Platform input moves the same switch. */
export const usePreviewPlatformSwitch = () => useContext(PreviewPlatformContext);

/** Platform marks (shapes from Simple Icons, CC0) drawn on a 24 grid; the web is a globe. */
const MARK: Record<Exclude<DesignPlatform, 'web'>, string> = {
  ios: 'M12.15 6.9c-.95 0-2.42-1.08-3.96-1.04-2.04.03-3.91 1.18-4.96 3.01-2.12 3.68-.55 9.1 1.52 12.09 1.01 1.45 2.21 3.09 3.79 3.04 1.52-.07 2.09-.99 3.94-.99 1.83 0 2.35.99 3.96.95 1.64-.03 2.68-1.48 3.68-2.95 1.16-1.69 1.64-3.33 1.66-3.42-.04-.01-3.18-1.22-3.22-4.86-.03-3.04 2.48-4.49 2.6-4.56-1.43-2.09-3.62-2.32-4.39-2.38-2-.16-3.68 1.09-4.61 1.09zM15.53 3.83c.84-1.01 1.4-2.43 1.25-3.83-1.21.05-2.66.81-3.53 1.82-.78.9-1.45 2.34-1.27 3.71 1.34.1 2.72-.69 3.56-1.7',
  android: 'M18.44 5.56l-2.03 3.5c-1.4-.6-2.9-.9-4.41-.9-1.52 0-3.02.3-4.42.9L5.34 5.56a.66.66 0 0 0-1.14.66l2.02 3.49C3.92 11.18 2.2 13.83 1.9 16.75h20.2c-.3-2.92-2.02-5.57-5.32-7.04l2.01-3.49a.66.66 0 0 0-1.14-.66zM7.23 12.01a.84.84 0 1 1 0 1.68.84.84 0 0 1 0-1.68zm9.53 0a.84.84 0 1 1 0 1.68.84.84 0 0 1 0-1.68z',
};

const PlatformMark = ({ os, size, color }: { os: DesignPlatform; size: number; color: string }) =>
  os === 'web' ? (
    // The library icon: its stroke follows the brand's icon weight.
    <Icon name={Globe} px={size} color={color} />
  ) : (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d={MARK[os]} fill={color} />
    </Svg>
  );

/**
 * Which platform a preview is drawn for: the three platform marks in a column
 * at the preview's left edge (not in the page header). Each one redraws the
 * preview natively for that platform.
 */
/** The platform marks: a column beside a preview, or a row above it where the screen is narrow. */
export const PlatformRail = ({ row }: { row?: boolean } = {}) => {
  const { os, setOs } = useContext(PreviewPlatformContext);
  const { theme, C } = useSite();
  return (
    <View role="radiogroup" aria-label="Show it as on" style={{ gap: theme.ui.space.tight, flexDirection: row ? 'row' : 'column' }}>
      {PLATFORMS.map((p) => {
        const on = os === p;
        return (
          <Pressable
            key={p}
            onPress={() => setOs(p)}
            role="radio"
            aria-checked={on}
            accessibilityLabel={PLATFORM_LABEL[p]}
            style={{ width: theme.ui.hit, height: theme.ui.hit, alignItems: 'center', justifyContent: 'center', borderRadius: theme.shape.chip, backgroundColor: on ? C.panelAlt : 'transparent', borderWidth: theme.system.border.width, borderColor: on ? C.accent : 'transparent' }}
          >
            <PlatformMark os={p} size={theme.ui.icon.md} color={on ? C.accent : C.faint} />
          </Pressable>
        );
      })}
    </View>
  );
};

/** The site's brand, dressed for the visitor's hour and weather (see engine/ambient). */
export const SiteProvider = ({ seed = 1, children }: { seed?: number; children: ReactNode }) => (
  <AmbientProvider>
    <SiteThemed seed={seed}>{children}</SiteThemed>
  </AmbientProvider>
);

/** Seed 1 is the site's own brand; any other seed draws a whole new design for the site (the name stays). */
export const siteSpecFor = (seed: number): AppSpec => {
  if (seed === 1) return SITE_SPEC;
  const drawn = shuffleLibrary(seed);
  return { ...drawn, brand: { ...drawn.brand, id: SITE_SPEC.brand.id, name: SITE_SPEC.brand.name, tagline: SITE_SPEC.brand.tagline } };
};

/**
 * The spec this page is drawn with: the site's brand for the seed, under the
 * current sky. Previews of the site's own design use it, so a component shown
 * on the page wears the same tokens as the page around it.
 */
export const usePageSpec = (seed: number): AppSpec => {
  const { ambient } = useSiteAmbient();
  return useMemo(() => ambientise(siteSpecFor(seed), ambient), [seed, ambient]);
};

const SiteThemed = ({ seed, children }: { seed: number; children: ReactNode }) => {
  const { ambient } = useSiteAmbient();
  const reduceMotion = useReduceMotion();
  // The site is a web page: its own parts use the brand's web design, like the library components on it.
  const spec = useMemo(() => specFor(siteSpecFor(seed), 'web'), [seed]);
  const theme = useMemo(() => themeFrom(personalise(ambientise(spec, ambient), { reduceMotion }), DESIGN_CATALOG), [spec, ambient, reduceMotion]);
  return (
    <AppgenomeProvider brand={spec} ambient={ambient}>
      <SiteThemeContext.Provider value={theme}>{children}</SiteThemeContext.Provider>
    </AppgenomeProvider>
  );
};

/** The site's colours, named for what the pages use them for. */
/**
 * `accent` is the brand colour as text (brandText): a fill with words on it uses
 * theme.colors.brand and onBrand, the pair the palette checks at 4.5:1.
 * `second` is the brand's second colour (the dot in the logo), for graphics: lines, marks, pulses.
 */
export type SiteColors = { bg: string; panel: string; panelAlt: string; border: string; text: string; muted: string; faint: string; accent: string; second: string; ok: string; bad: string };

/** The site's theme and its colours (never a nested preview's). */
export const useSite = (): { theme: Theme; C: SiteColors } => {
  const theme = useContext(SiteThemeContext);
  if (!theme) throw new Error('useSite must be used inside <SiteProvider>');
  const C = useMemo<SiteColors>(
    () => ({
      bg: theme.colors.bg,
      panel: theme.colors.surface,
      panelAlt: theme.colors.surfaceSunken,
      border: theme.colors.outline,
      text: theme.colors.onSurface,
      muted: theme.colors.onSurfaceMuted,
      // Hints stay readable: the quietest text the palette guarantees at 4.5:1.
      faint: theme.colors.onSurfaceMuted,
      accent: theme.colors.brandText,
      // The dot in the logo: the same colour, lifted to 3:1 on the page.
      second: logoSecond(theme.colors),
      ok: theme.colors.success,
      bad: theme.colors.danger,
    }),
    [theme],
  );
  return { theme, C };
};

/**
 * Styles that read the site theme: `make` is a module-level function of the
 * site's colours and theme, built once per theme (not per render).
 */
export const useSiteSheet = <S,>(make: (C: SiteColors, theme: Theme) => S): { C: SiteColors; theme: Theme; s: S } => {
  const { C, theme } = useSite();
  return useMemo(() => ({ C, theme, s: make(C, theme) }), [C, theme, make]);
};

/** Code is the one face the brand does not choose. */
export const MONO = Platform.select({ web: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace', default: 'monospace' });
/** Page width, in body-text lines: wide enough for a phone beside a table. */
const PAGE_EMS = 74;
/** A readable line for prose, in body-text widths. */
/** A readable line: about 70 characters of body text (rule line-length). */
const MEASURE_EMS = 34;

export const usePageWidth = () => {
  const { theme } = useSite();
  const em = theme.type.body.fontSize ?? 0;
  return { page: em * PAGE_EMS, measure: em * MEASURE_EMS };
};

type Role = NonNullable<ComponentProps<typeof Txt>['variant']>;

export type TypeRole = Role;

/** Site text: every size is one of the brand's type roles, never a pixel value. */
export const T = ({ children, role, muted, faint, bold, mono, color, style, numberOfLines }: {
  children: ReactNode;
  /** The type role (display, title, headline, body, caption, micro). Defaults to body (headline when bold). */
  role?: Role;
  muted?: boolean;
  faint?: boolean;
  bold?: boolean;
  mono?: boolean;
  color?: string;
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
}) => {
  const { theme, C } = useSite();
  return (
    <Txt
      variant={role ?? (bold ? 'headline' : 'body')}
      numberOfLines={numberOfLines}
      color={color ?? (faint ? C.faint : muted ? C.muted : C.text)}
      style={[bold ? { fontWeight: theme.ui.weight.bold } : null, mono ? { fontFamily: MONO, letterSpacing: 0, textTransform: 'none' } : null, style]}
    >
      {children}
    </Txt>
  );
};

export const H = ({ children, level = 2 }: { children: ReactNode; level?: 1 | 2 | 3 }) => {
  const { C } = useSite();
  return (
    <View accessibilityRole="header">
      <Txt variant={level === 1 ? 'display' : level === 2 ? 'title' : 'headline'} color={C.text}>
        {children}
      </Txt>
    </View>
  );
};

export const Eyebrow = ({ children }: { children: ReactNode }) => {
  const { C } = useSite();
  return (
    <Txt variant="label" color={C.accent}>
      {children}
    </Txt>
  );
};

/** The library's own button, in the site's brand. */
export const Btn = ({ label, onPress, kind = 'secondary' }: { label: string; onPress: () => void; kind?: 'primary' | 'secondary' | 'ghost' }) => <Button label={label} onPress={onPress} kind={kind} />;

/** A choice or a small action: the library's chip, so its shape and fill follow the brand. */
export const Pill = ({ label, active, onPress, tone }: { label: string; active?: boolean; onPress: () => void; tone?: 'bad' }) => {
  const { theme, C } = useSite();
  const bad = tone === 'bad' && !active;
  if (!bad) return <Chip label={label} active={active} onPress={onPress} />;
  return (
    <Tap label={label} selected={!!active} onPress={onPress}>
      <View
        style={{
          minHeight: theme.system.size.chip,
          paddingHorizontal: theme.ui.space.stack,
          justifyContent: 'center',
          borderRadius: theme.shape.chip,
          borderWidth: theme.system.border.width,
          borderColor: active ? C.text : bad ? C.bad : C.border,
          backgroundColor: active ? C.text : C.panelAlt,
        }}
      >
        <T role="caption" bold={active} color={active ? C.bg : bad ? C.bad : C.text}>
          {label}
        </T>
      </View>
    </Tap>
  );
};

/**
 * A text link. The current page among links (the header) is marked the way the
 * brand's tabs mark theirs: a line under it, a tinted pill, a dot, or bold alone.
 * Hover underlines it when the brand underlines links only on interaction.
 */
export const Link = ({ label, onPress, role = 'caption', active }: { label: string; onPress: () => void; role?: Role; active?: boolean }) => {
  const { C, theme } = useSite();
  const [hover, setHover] = useState(false);
  const mark = theme.genes.tabs?.indicator ?? 'underline';
  const line = mark === 'underline' || mark === 'sub' || mark === 'segment' ? 'line' : mark === 'dot' ? 'dot' : mark === 'pill' || mark === 'tonal' || mark === 'outline' ? 'pill' : 'bold';
  const underline = hover && theme.genes.link?.underline !== 'none';
  const pad = active && line === 'pill' ? theme.ui.space.inline : 0;
  return (
    <Pressable
      onPress={onPress}
      onHoverIn={() => setHover(true)}
      onHoverOut={() => setHover(false)}
      accessibilityRole="link"
      aria-current={active ? 'page' : undefined}
      // The touch area is the hit size (rule hit-area), like the library's Tap; the text stays its size inside.
      style={{ minHeight: theme.ui.hit, minWidth: theme.ui.hit, justifyContent: 'center', alignSelf: 'flex-start' }}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: theme.ui.space.tight,
          paddingHorizontal: pad,
          borderRadius: theme.shape.chip,
          backgroundColor: active && line === 'pill' ? theme.colors.brandContainer : 'transparent',
          borderWidth: active && mark === 'outline' ? theme.system.border.width : 0,
          borderColor: C.accent,
        }}
      >
        {active && line === 'dot' ? <View style={{ width: theme.ui.track.thin, height: theme.ui.track.thin, borderRadius: theme.ui.track.thin / 2, backgroundColor: C.accent }} /> : null}
        <View>
          <T role={role} color={active && line !== 'bold' ? theme.colors.brandText : hover || active ? C.text : C.muted} bold={active} style={underline ? { textDecorationLine: 'underline' } : undefined}>
            {label}
          </T>
          {active && line === 'line' ? <View style={{ height: theme.ui.track.line, borderRadius: theme.ui.track.line / 2, backgroundColor: C.accent }} /> : null}
        </View>
      </View>
    </Pressable>
  );
};

export const openUrl = (url: string) => void Linking.openURL(url);

const copy = (text: string) => {
  if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) void navigator.clipboard.writeText(text);
};

/** A code block with a copy button. */
export const Code = ({ code, title }: { code: string; title?: string }) => {
  const { theme, C } = useSite();
  const [copied, setCopied] = useState(false);
  const line = theme.system.border.width;
  return (
    <View style={{ backgroundColor: C.bg, borderRadius: theme.shape.surface, borderWidth: line, borderColor: C.border, overflow: 'hidden' }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: theme.ui.space.inset, borderBottomWidth: line, borderBottomColor: C.border }}>
        <T role="micro" faint mono>
          {title ?? ''}
        </T>
        <Tap
          label="Copy code"
          onPress={() => {
            copy(code);
            setCopied(true);
            setTimeout(() => setCopied(false), theme.ui.motion.roles.fade.duration + COPIED_MS);
          }}
        >
          <T role="micro" color={copied ? C.ok : C.muted}>
            {copied ? 'Copied' : 'Copy'}
          </T>
        </Tap>
      </View>
      <ScrollView horizontal contentContainerStyle={{ padding: theme.ui.space.inset }}>
        <T role="caption" mono>
          {code}
        </T>
      </ScrollView>
    </View>
  );
};
/** How long "Copied" stays, on top of the fade. */
const COPIED_MS = 1200;

/** A raised surface: the library's Card in the site's brand. */
export const Panel = ({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) => <Card style={style}>{children}</Card>;

/** A page section: centred column with an eyebrow, title and intro. */
export const Section = ({ eyebrow, title, intro, children, onLayout }: { eyebrow?: string; title?: string; intro?: string; children: ReactNode; onLayout?: (y: number) => void }) => {
  const { theme } = useSite();
  const { page, measure } = usePageWidth();
  return (
    <View
      style={{ width: '100%', maxWidth: page, alignSelf: 'center', paddingHorizontal: theme.ui.space.gutter, paddingVertical: theme.ui.space.section * 2, gap: theme.ui.space.section }}
      onLayout={(e) => onLayout?.(e.nativeEvent.layout.y)}
    >
      {eyebrow || title || intro ? (
        <View style={{ gap: theme.ui.space.stack, maxWidth: measure }}>
          {eyebrow ? <Eyebrow>{eyebrow}</Eyebrow> : null}
          {title ? <H>{title}</H> : null}
          {intro ? <T role="body" muted>{intro}</T> : null}
        </View>
      ) : null}
      {children}
    </View>
  );
};

/**
 * Numbered steps: one short title and one or two sentences each, side by side
 * when the page is wide and stacked on a phone. Optional content (code, a
 * preview) sits under the text.
 */
export const Steps = ({ steps, stacked }: { steps: readonly { title: string; body: string; children?: ReactNode }[]; /** One under another even when wide (steps that hold code). */ stacked?: boolean }) => {
  const { theme, C } = useSite();
  const { width } = useWindowDimensions();
  const sp = theme.ui.space;
  const row = !stacked && width >= (theme.type.body.fontSize ?? 0) * STEPS_ROW_EMS;
  const dot = theme.ui.avatar.sm;
  const tileFill = theme.genes['icon-tile']?.fill ?? 'soft';
  // A solid tile carries onAccent: it must be filled with the accent that pair was checked against.
  const tileBg = tileFill === 'solid' ? theme.colors.brand : tileFill === 'outline' ? 'transparent' : tileFill === 'alt' ? C.panelAlt : theme.colors.brandContainer;
  return (
    <View style={[{ gap: sp.stack }, row && { flexDirection: 'row', alignItems: 'stretch' }]}>
      {steps.map((st, i) => (
        <Card key={st.title} style={row ? { flex: 1 } : undefined}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: sp.stack }}>
            {/* The number sits in the brand's icon tile: its shape and fill. */}
            <View style={{ width: dot, height: dot, borderRadius: Math.min(dot / 2, theme.shape.tile), backgroundColor: tileBg, borderWidth: tileFill === 'outline' ? theme.system.border.width : 0, borderColor: C.accent, alignItems: 'center', justifyContent: 'center' }}>
              <T role="caption" bold color={tileFill === 'solid' ? theme.colors.onBrand : theme.colors.brandText}>{String(i + 1)}</T>
            </View>
            <T role="headline" bold style={{ flex: 1 }}>{st.title}</T>
          </View>
          <T role="caption" muted>{st.body}</T>
          {st.children}
        </Card>
      ))}
    </View>
  );
};
const STEPS_ROW_EMS = 56;

/** The top of a docs page: where it sits, its title and one sentence on what it is for. */
export const PageTitle = ({ trail, title, summary }: { trail: string; title: string; summary: string }) => {
  const { theme } = useSite();
  const { measure } = usePageWidth();
  return (
    <View style={{ gap: theme.ui.space.inline, maxWidth: measure }}>
      <T role="caption" faint>{trail}</T>
      <H level={1}>{title}</H>
      <T role="body" muted>{summary}</T>
    </View>
  );
};

/** A titled block on a docs page. */
/** A page's sections, as its Blocks report them ("On this page" in the docs index). */
export const SectionsContext = createContext<((section: { id: string; label: string }) => void) | null>(null);

/** The id a section is reached by (its anchor on the web). */
export const sectionId = (title: string): string => `s-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;

export const Block = ({ title, intro, children }: { title: string; intro?: string; children?: ReactNode }) => {
  const { theme } = useSite();
  const { measure } = usePageWidth();
  const report = useContext(SectionsContext);
  const id = sectionId(title);
  useEffect(() => report?.({ id, label: title }), [report, id, title]);
  return (
    <View nativeID={id} style={{ gap: theme.ui.space.stack }}>
      <H level={2}>{title}</H>
      {intro ? <T role="body" muted style={{ maxWidth: measure }}>{intro}</T> : null}
      {children}
    </View>
  );
};

/** A short list with a bullet per line. */
export const Bullets = ({ items }: { items: readonly string[] }) => {
  const { theme, C } = useSite();
  const { measure } = usePageWidth();
  return (
    <View style={{ gap: theme.ui.space.inline, maxWidth: measure }}>
      {items.map((x) => (
        <View key={x} style={{ flexDirection: 'row', gap: theme.ui.space.stack }}>
          <T role="body" color={C.accent}>•</T>
          <T role="body" muted style={{ flex: 1 }}>{x}</T>
        </View>
      ))}
    </View>
  );
};
