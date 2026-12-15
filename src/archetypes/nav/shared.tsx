import { type ReactNode } from 'react';
import { useMeasuredWidth } from '../ui/measure';
import { SideNav } from '../ui/sidenav';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { findIntent } from '../../engine/catalog';
import { DESIGN_CATALOG } from '../../engine/design-catalog';
import { useApp } from '../../runtime/app-context';
import { useNav, useNavActions } from '../../runtime/router';
import { useTheme } from '../../runtime/theme';
import { Txt } from '../ui/primitives';
import { BarContext, Icon, IconButton, type IconSource } from '../ui/kit';
import { Badge } from '../ui/controls';
import { useStrings } from '../../runtime/strings';
import { useDesignReport, useUsageReport } from '../../runtime/design-registry';
import { usePressFeedback } from '../ui/press';


/** An intent's label from the app's domain catalog (AppgenomeProvider `catalog`); the id itself when it has none. */
export const useLabelOf = (): ((intent: string) => string) => {
  const catalog = useApp().catalog ?? DESIGN_CATALOG;
  return (intent: string) => findIntent(catalog, intent)?.label ?? intent;
};

/** The title face on a headline: how the brand's name and screen titles read in the top bar. */
const useTitleFace = () => {
  const theme = useTheme();
  return { fontFamily: theme.type.title.fontFamily, fontWeight: theme.type.title.fontWeight, textTransform: theme.type.title.textTransform };
};

/**
 * Logo and name in the top bar. A real logo always shows. Without
 * one, gene top-bar.brand picks a monogram: the name's initial on the accent,
 * at the logo's size. `name` overrides the brand's name.
 */
export const Brandmark = ({ name: given }: { name?: string }) => {
  const { logo, spec } = useApp();
  const theme = useTheme();
  const face = useTitleFace();
  const size = theme.ui.brandmark;
  const name = given ?? spec.brand.name;
  const radius = Math.min(theme.shape.tile, size / 2);
  // A real logo always shows; the gene only decides whether a monogram stands in for a missing one.
  const mark =
    logo ? (
      <Image source={logo} style={{ width: size, height: size, borderRadius: radius }} accessibilityLabel={`${name} logo`} />
    ) : theme.genes['top-bar']?.brand === 'name' ? null : (
      // The name is read right after it, so the monogram is decoration only.
      <View aria-hidden importantForAccessibility="no-hide-descendants" style={{ width: size, height: size, borderRadius: radius, backgroundColor: theme.colors.brand, alignItems: 'center', justifyContent: 'center' }}>
        <Txt variant="headline" color={theme.colors.onBrand} style={face}>{name.trim().charAt(0).toUpperCase()}</Txt>
      </View>
    );
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.ui.space.inline }}>
      {mark}
      <Txt variant="headline" style={face}>{name}</Txt>
    </View>
  );
};

export const ProfileButton = () => {
  const nav = useNavActions();
  return <IconButton icon="profile" label="Profile" tone="filled" onPress={() => nav.go('profile')} />;
};

/**
 * A flow (the workout session) owns the whole screen in every navigation model:
 * no top bar, no tabs, its own single way out. Two exits stacked read as a bug.
 */
export const useIsFlow = (): boolean => {
  const nav = useNav();
  return findIntent(useApp().catalog ?? DESIGN_CATALOG, nav.route.intent)?.kind === 'flow';
};

/**
 * A way back, in the accent. Gene top-bar.back: the chevron with the word
 * (iOS), or the arrow alone (Android), the word kept as its accessible name.
 * Router-free: `onPress` does the going back.
 */
export const BackButton = ({ label: given, onPress }: { /** Defaults to the library's "Back" (provider `strings`). */ label?: string; onPress: () => void }) => {
  const theme = useTheme();
  const strings = useStrings();
  const feedback = usePressFeedback();
  const label = given ?? strings.back;
  const iconOnly = theme.genes['top-bar']?.back === 'icon';
  return (
    <Pressable
      {...feedback.props}
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={theme.ui.space.inline}
      style={[feedback.style, { minHeight: theme.system.size.touch, minWidth: theme.system.size.touch, flexDirection: 'row', alignItems: 'center', gap: theme.ui.space.hairline, paddingRight: iconOnly ? 0 : theme.ui.space.stack }]}
    >
      <Icon name="back" size="lg" color={iconOnly ? theme.colors.onSurface : theme.colors.brandText} />
      {iconOnly ? null : <Txt variant="headline" color={theme.colors.brandText}>{label}</Txt>}
    </Pressable>
  );
};

/** BackButton wired to the app runtime's router. */
export const RoutedBackButton = ({ label }: { label?: string }) => {
  const nav = useNavActions();
  return <BackButton label={label} onPress={nav.back} />;
};

/**
 * Top app bar: leading (brand or back), an optional screen title, trailing
 * actions. No border: content scrolls under a quiet bar. Gene top-bar.title
 * places the title: in the bar after the leading part, centred in the bar
 * (M3 centre-aligned), or large under the bar (iOS large title).
 */
export const TopBar = ({ leading, title, trailing }: { leading?: ReactNode; title?: string; trailing?: ReactNode }) => {
  useUsageReport('top-bar', { title: title ?? '' });
  const theme = useTheme();
  const face = useTitleFace();
  const place = theme.genes['top-bar']?.title ?? 'inline';
  const sp = theme.ui.space;
  const bar = (inBar: ReactNode) => (
    // dataSet: the design check finds the bar and the platform it is drawn for (rule bar-filled-action).
    <View
      {...{ dataSet: { agBar: 'top', agPlatform: theme.platform } }}
      style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: inBar ? sp.inline : undefined, paddingHorizontal: sp.gutter, minHeight: theme.ui.topBar, backgroundColor: theme.colors.bg }}
    >
      <BarContext.Provider value>
        {leading}
        {inBar}
        {/* Actions always sit at the trailing edge (HIG, M3), even when nothing leads the bar. */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: sp.tight, marginLeft: 'auto' }}>{trailing}</View>
      </BarContext.Provider>
    </View>
  );
  if (!title) return bar(null);
  if (place === 'large')
    return (
      <View style={{ backgroundColor: theme.colors.bg }}>
        {bar(null)}
        <View accessibilityRole="header" style={{ paddingHorizontal: sp.gutter, paddingBottom: sp.inline }}>
          <Txt variant="title" numberOfLines={1} style={face}>{title}</Txt>
        </View>
      </View>
    );
  return bar(
    <View accessibilityRole="header" style={{ flex: 1, alignItems: place === 'center' ? 'center' : 'flex-start' }}>
      <Txt variant="headline" numberOfLines={1} style={face}>{title}</Txt>
    </View>,
  );
};

export type TabBarItem = {
  id: string;
  label: string;
  icon: IconSource;
  active: boolean;
  onPress: () => void;
  /** A count or short status drawn on the icon (a bag's item count). Read after the label. */
  badge?: number | string;
  /** How the badge is read out ("2 items"), when the bare value would not say enough. */
  badgeLabel?: string;
};

/**
 * Bottom tab bar: line icons with labels, the selected tab marked by shape plus
 * colour (never colour alone). Genes: indicator (tinted pill behind the icon,
 * underline, dot, a line on the bar's top edge, or an accent disc), labels
 * (always shown, or only on the active tab — the rules allow that only with a
 * pill or disc) and icon (the active one stays a line drawing or is filled in). An item's `badge` sits on its icon's
 * corner and is part of the tab's accessible name ("Bag, 2 items").
 */
/** react-native-web turns dataSet into data-* attributes; native ignores it. */
const TAB_BAR_DATA = { dataSet: { kind: 'tab-bar' } } as const;

export const TabBar = ({ items, center }: { items: TabBarItem[]; center?: ReactNode }) => {
  const theme = useTheme();
  const strings = useStrings();
  const half = center ? Math.ceil(items.length / 2) : items.length;
  const ind = theme.ui.tabIndicator;
  const indicator = theme.genes['tab-bar']?.indicator ?? 'pill';
  const labels = theme.genes['tab-bar']?.labels ?? 'always';
  const filledIcon = theme.genes['tab-bar']?.icon === 'fill-active';
  const floating = theme.genes['tab-bar']?.place === 'floating';
  // iOS: no shape at all, the tab is marked by its colour and its filled icon.
  const tint = indicator === 'tint';
  const feedback = usePressFeedback();
  const line = theme.ui.track.line;
  const pill = Math.min(theme.shape.chip, ind.height / 2);
  const tab = (it: (typeof items)[number]) => (
    <Pressable
      key={it.id}
      {...feedback.props}
      accessibilityRole="tab"
      aria-selected={it.active}
      accessibilityLabel={it.badge === undefined || it.badge === '' ? it.label : strings.badge(it.label, it.badgeLabel ?? String(it.badge))}
      onPress={it.onPress}
      style={[feedback.style, { flex: 1, alignItems: 'center', justifyContent: 'center', gap: theme.ui.space.tight, minHeight: theme.system.size.tabBar }]}
    >
      {indicator === 'topline' ? (
        // On the bar's top edge, over the hairline: the tab is lit from above.
        <View style={{ position: 'absolute', top: -theme.ui.space.tight, width: ind.width, height: line, backgroundColor: it.active ? theme.colors.brand : 'transparent' }} />
      ) : null}
      <View
        style={{
          width: ind.width,
          height: ind.height,
          borderRadius: pill,
          alignItems: 'center',
          justifyContent: 'center',
          // The selected tab's pill is a selection, not an action: the accent container (Material 3 navigation indicator).
          backgroundColor: it.active && indicator === 'pill' ? theme.colors.accentContainer : 'transparent',
          borderBottomWidth: indicator === 'underline' ? line : 0,
          borderColor: it.active ? theme.colors.brand : 'transparent',
        }}
      >
        {it.active && indicator === 'solid' ? (
          <View style={{ position: 'absolute', width: ind.height, height: ind.height, borderRadius: ind.height / 2, backgroundColor: theme.colors.brand }} />
        ) : null}
        <Icon
          name={it.icon}
          size="lg"
          color={it.active ? (indicator === 'solid' ? theme.colors.onBrand : indicator === 'pill' ? theme.colors.onAccentContainer : theme.colors.brandText) : theme.colors.onSurfaceMuted}
          fill={it.active && filledIcon ? (tint ? theme.colors.brandText : indicator === 'pill' ? theme.colors.accentContainer : theme.colors.brandContainer) : undefined}
        />
        {it.badge === undefined || it.badge === '' ? null : (
          // On the icon's top corner, half over it; the tab's name already says it, so it is hidden from screen readers.
          <View
            pointerEvents="none"
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={{ position: 'absolute', top: -theme.ui.space.tight, left: ind.width / 2 + theme.ui.icon.lg / 2 - theme.ui.space.inline }}
          >
            <Badge value={it.badge} />
          </View>
        )}
      </View>
      {indicator === 'dot' ? <View style={{ width: theme.ui.track.thin, height: theme.ui.track.thin, borderRadius: theme.ui.track.thin / 2, backgroundColor: it.active ? theme.colors.brand : 'transparent' }} /> : null}
      {labels === 'always' || it.active ? (
        <Txt variant="micro" numberOfLines={1} style={{ fontWeight: it.active ? theme.ui.weight.bold : theme.ui.weight.medium, color: it.active ? (tint ? theme.colors.brandText : theme.colors.onSurface) : theme.colors.onSurfaceMuted }}>{it.label}</Txt>
      ) : null}
    </Pressable>
  );
  useDesignReport('tab-count', { count: items.length });
  return (
    <View
      // The web marks the tab bar (data-kind) so the design check can count its tabs (rule tab-count).
      {...TAB_BAR_DATA}
      style={
        floating
          ? // Floating: the bar is a raised, rounded surface inset from the screen's edges; the page shows around it.
            [theme.lift(2), { flexDirection: 'row', alignItems: 'center', backgroundColor: theme.colors.surface, borderRadius: theme.shape.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: theme.colors.outline, marginHorizontal: theme.ui.space.gutter, marginBottom: theme.ui.space.inline, paddingHorizontal: theme.ui.space.tight, paddingVertical: theme.ui.space.tight }]
          : { flexDirection: 'row', alignItems: 'center', backgroundColor: theme.colors.surface, borderTopWidth: StyleSheet.hairlineWidth, borderColor: theme.colors.outline, paddingHorizontal: theme.ui.space.tight, paddingBottom: theme.ui.space.inline, paddingTop: theme.ui.space.tight }
      }>
      {items.slice(0, half).map(tab)}
      {center}
      {items.slice(half).map(tab)}
    </View>
  );
};

/** The window is wide (two phone columns, M3's expanded size class) when its width reaches this many phone columns. */
const WIDE_COLUMNS = 2;

/**
 * On the web, a window two phones wide or more gets a side menu instead of a
 * bottom tab bar (no tab bar on a desktop). Measured on the app's own box, so
 * a phone-sized frame inside a wide page stays a phone.
 */
export const useWideWeb = (): [boolean, ReturnType<typeof useMeasuredWidth>[1]] => {
  const theme = useTheme();
  const [width, onLayout] = useMeasuredWidth();
  return [theme.platform === 'web' && width >= theme.ui.layout.phone * WIDE_COLUMNS, onLayout];
};

/** The destinations as a side menu, for wide web windows. */
export const DestinationsMenu = ({ destinations, current, onPick }: { destinations: readonly string[]; current: string; onPick: (id: string) => void }) => {
  const theme = useTheme();
  const { spec } = useApp();
  const labelOf = useLabelOf();
  return (
    <View style={{ width: theme.ui.layout.phone / WIDE_COLUMNS, paddingTop: theme.ui.space.gutter, paddingLeft: theme.ui.space.gutter }}>
      <SideNav label="Sections" value={current} onChange={onPick} groups={[{ title: spec.brand.name, items: destinations.map((id) => ({ id, label: labelOf(id) })) }]} />
    </View>
  );
};

/** A tab screen's title, shown large under the bar where the brand's top bar asks for it (iOS large titles). */
export const useLargeTitle = (atRoot: boolean): string | undefined => {
  const theme = useTheme();
  const nav = useNav();
  const labelOf = useLabelOf();
  return atRoot && theme.genes['top-bar']?.title === 'large' ? labelOf(nav.route.intent) : undefined;
};

/** The one main action set in the bar instead of floating, where the brand's FAB stays in place (iOS has no floating buttons). */
export const InlineAction = ({ label, onPress }: { label: string; onPress: () => void }) => <IconButton icon="session" label={label} tone="tint" onPress={onPress} />;
