import { useInSheet } from './overlay';
import { createContext, useEffect, useId, type ReactNode } from 'react';
import { Platform, ScrollView, View, type ScrollViewProps } from 'react-native';
import { useTheme, type Theme } from '../../runtime/theme';

/**
 * The scrollbar, on the web. iOS and Android never show a scrollbar: the
 * system flashes a thin indicator over the content while it scrolls. So a
 * screen drawn for a phone (a preview, ?os=ios) hides it (rule
 * phone-scrollbar); only a web design wears the brand's. Genes: width (thin or auto), thumb (muted or accent), track
 * (none or tinted) and shape (round or square). Every value comes from the
 * theme: colours from the palette, thickness from the spacing roles, the
 * thumb's inset from the border width. It is written as CSS, scoped to one
 * part of the page, so a phone preview inside a page keeps its own.
 */

/** The data attribute that marks a scrollbar scope (react-native-web writes dataSet as data-*). */
const ATTR = 'data-ag-scroll';

export type ScrollbarLook = { width: 'thin' | 'auto'; size: number; thumb: string; thumbHover: string; track: string; radius: number; inset: number };

/** What the brand's scrollbar looks like, from its genes and tokens. */
export const scrollbarLook = (theme: Theme): ScrollbarLook => {
  const g = theme.genes.scrollbar ?? {};
  const thin = (g.width ?? 'thin') === 'thin';
  const size = thin ? theme.ui.space.inline : theme.ui.space.stack;
  const accent = g.thumb === 'accent';
  return {
    width: thin ? 'thin' : 'auto',
    size,
    thumb: accent ? theme.colors.brand : theme.colors.onSurfaceMuted,
    thumbHover: accent ? theme.colors.brandText : theme.colors.onSurface,
    track: g.track === 'tinted' ? theme.colors.surfaceSunken : 'transparent',
    radius: g.shape === 'square' ? 0 : size,
    inset: theme.system.border.width,
  };
};

/** The CSS for one scope (null: the whole page). */
export const scrollbarCss = (theme: Theme, scope: string | null): string => {
  const l = scrollbarLook(theme);
  const self = scope === null ? 'html' : `[${ATTR}="${scope}"]`;
  const all = scope === null ? '*' : `${self}, ${self} *`;
  const bar = (part: string) => (scope === null ? `::-webkit-scrollbar${part}` : `${self}::-webkit-scrollbar${part}, ${self} ::-webkit-scrollbar${part}`);
  if (theme.platform !== 'web') return [`${all} { scrollbar-width: none; }`, `${bar('')} { display: none; width: 0; height: 0; }`].join('\n');
  return [
    `${all} { scrollbar-width: ${l.width}; scrollbar-color: ${l.thumb} ${l.track}; }`,
    `${bar('')} { width: ${l.size}px; height: ${l.size}px; background: ${l.track}; }`,
    `${bar('-track')} { background: ${l.track}; }`,
    `${bar('-thumb')} { background: ${l.thumb}; background-clip: padding-box; border: ${l.inset}px solid transparent; border-radius: ${l.radius}px; }`,
    `${bar('-thumb:hover')} { background: ${l.thumbHover}; background-clip: padding-box; }`,
    `${bar('-corner')} { background: ${l.track}; }`,
  ].join('\n');
};

/** Writes the brand's scrollbar CSS for a scope while mounted (web only). */
export const ScrollbarStyle = ({ scope }: { scope: string | null }) => {
  const theme = useTheme();
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const el = document.createElement('style');
    el.setAttribute('data-appgenome-scrollbar', scope ?? 'page');
    el.textContent = scrollbarCss(theme, scope);
    document.head.appendChild(el);
    // The design check reads the platform a scope is drawn for (rule phone-scrollbar).
    const host = scope === null ? document.documentElement : null;
    host?.setAttribute('data-ag-platform', theme.platform);
    return () => {
      el.remove();
      host?.removeAttribute('data-ag-platform');
    };
  }, [theme, scope]);
  return null;
};

/** Whether a provider above already styles the page's scrollbars. */
export const ScrollbarScopeContext = createContext(false);

/** The props that make a view a scrollbar scope. */
export const scrollbarScope = (id: string, platform?: string) => ({ dataSet: platform ? { agScroll: id, agPlatform: platform } : { agScroll: id } });

/** A safe id for a scope (useId's colons kept out of the CSS selector). */
export const useScrollbarScopeId = (): string => `s${useId().replace(/[^a-zA-Z0-9]/g, '')}`;

/**
 * A scroll view that wears the brand's scrollbar wherever it sits (a preview
 * inside a page in another brand, a panel). AppgenomeProvider already styles
 * every scrollbar of its own screen; use this for an area in another theme.
 */
export const ScrollArea = ({ children, ...props }: ScrollViewProps & { children?: ReactNode }) => {
  const id = useScrollbarScopeId();
  const theme = useTheme();
  const { platform } = theme;
  // A sheet already scrolls: a second scroller inside it would trap the finger and drop the
  // sheet's spacing, so here the content simply keeps the sheet's rhythm (rule nested-scroll).
  if (useInSheet()) return <View style={{ gap: theme.ui.space.inset }}>{children}</View>;
  return (
    <View {...scrollbarScope(id, platform)} style={{ flexShrink: 1, minHeight: 0 }}>
      <ScrollbarStyle scope={id} />
      <ScrollView {...props}>{children}</ScrollView>
    </View>
  );
};
