import { type ReactNode } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { findIntent } from '../../engine/catalog';
import { fitnessCatalog } from '../../domain/fitness/catalog';
import { useApp } from '../../runtime/app-context';
import { useNav, useNavActions } from '../../runtime/router';
import { useTheme } from '../../runtime/theme';
import { Txt } from '../ui/primitives';
import { Icon, IconButton, type IconSource } from '../ui/kit';


export const labelOf = (intent: string): string => findIntent(fitnessCatalog, intent)?.label ?? intent;

/** The title face on a headline: how the brand's name and screen titles read in the top bar. */
const useTitleFace = () => {
  const theme = useTheme();
  return { fontFamily: theme.type.title.fontFamily, fontWeight: theme.type.title.fontWeight, textTransform: theme.type.title.textTransform };
};

/**
 * Logo and name in the top bar. Gene top-bar.brand: logo + name, or the name
 * alone. Without a logo it draws a monogram: the name's initial on the accent,
 * at the logo's size. `name` overrides the brand's name.
 */
export const Brandmark = ({ name: given }: { name?: string }) => {
  const { logo, spec } = useApp();
  const theme = useTheme();
  const face = useTitleFace();
  const size = theme.ui.brandmark;
  const name = given ?? spec.brand.name;
  const radius = Math.min(theme.shape.tile, size / 2);
  const mark =
    theme.genes['top-bar']?.brand === 'name' ? null : logo ? (
      <Image source={logo} style={{ width: size, height: size, borderRadius: radius }} accessibilityLabel={`${name} logo`} />
    ) : (
      // The name is read right after it, so the monogram is decoration only.
      <View aria-hidden importantForAccessibility="no-hide-descendants" style={{ width: size, height: size, borderRadius: radius, backgroundColor: theme.colors.accent, alignItems: 'center', justifyContent: 'center' }}>
        <Txt variant="headline" color={theme.colors.onAccent} style={face}>{name.trim().charAt(0).toUpperCase()}</Txt>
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
  return findIntent(fitnessCatalog, nav.route.intent)?.kind === 'flow';
};

/** A way back: chevron and label in the accent. Router-free: `onPress` does the going back. */
export const BackButton = ({ label = 'Back', onPress }: { label?: string; onPress: () => void }) => {
  const theme = useTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={theme.ui.space.inline} style={{ minHeight: theme.system.size.touch, flexDirection: 'row', alignItems: 'center', gap: theme.ui.space.hairline, paddingRight: theme.ui.space.stack }}>
      <Icon name="back" size="lg" color={theme.colors.accentText} />
      <Txt variant="headline" color={theme.colors.accentText}>{label}</Txt>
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
 * actions. No border: content scrolls under a quiet bar.
 */
export const TopBar = ({ leading, title, trailing }: { leading?: ReactNode; title?: string; trailing?: ReactNode }) => {
  const theme = useTheme();
  const face = useTitleFace();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: title ? theme.ui.space.inline : undefined, paddingHorizontal: theme.ui.space.gutter, minHeight: theme.ui.topBar, backgroundColor: theme.colors.bg }}>
      {leading}
      {title ? (
        <View accessibilityRole="header" style={{ flex: 1 }}>
          <Txt variant="headline" numberOfLines={1} style={face}>{title}</Txt>
        </View>
      ) : null}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.ui.space.tight }}>{trailing}</View>
    </View>
  );
};

/**
 * Bottom tab bar: line icons with labels, the selected tab marked by shape plus
 * colour (never colour alone). Genes: indicator (tinted pill behind the icon,
 * underline, or dot) and labels (always shown, or only on the active tab — the
 * rules allow that only with the pill).
 */
export const TabBar = ({ items, center }: { items: { id: string; label: string; icon: IconSource; active: boolean; onPress: () => void }[]; center?: ReactNode }) => {
  const theme = useTheme();
  const half = center ? Math.ceil(items.length / 2) : items.length;
  const ind = theme.ui.tabIndicator;
  const indicator = theme.genes['tab-bar']?.indicator ?? 'pill';
  const labels = theme.genes['tab-bar']?.labels ?? 'always';
  const pill = Math.min(theme.shape.chip, ind.height / 2);
  const tab = (it: (typeof items)[number]) => (
    <Pressable
      key={it.id}
      accessibilityRole="tab"
      aria-selected={it.active}
      accessibilityLabel={it.label}
      onPress={it.onPress}
      style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: theme.ui.space.tight, minHeight: theme.system.size.tabBar }}
    >
      <View
        style={{
          width: ind.width,
          height: ind.height,
          borderRadius: pill,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: it.active && indicator === 'pill' ? theme.colors.accentSoft : 'transparent',
          borderBottomWidth: indicator === 'underline' ? theme.ui.track.line : 0,
          borderColor: it.active ? theme.colors.accent : 'transparent',
        }}
      >
        <Icon name={it.icon} size="lg" color={it.active ? theme.colors.accentText : theme.colors.textMuted} />
      </View>
      {indicator === 'dot' ? <View style={{ width: theme.ui.track.thin, height: theme.ui.track.thin, borderRadius: theme.ui.track.thin / 2, backgroundColor: it.active ? theme.colors.accent : 'transparent' }} /> : null}
      {labels === 'always' || it.active ? (
        <Txt variant="micro" numberOfLines={1} style={{ fontWeight: it.active ? theme.ui.weight.bold : theme.ui.weight.medium, color: it.active ? theme.colors.text : theme.colors.textMuted }}>{it.label}</Txt>
      ) : null}
    </Pressable>
  );
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: theme.colors.surface, borderTopWidth: StyleSheet.hairlineWidth, borderColor: theme.colors.border, paddingHorizontal: theme.ui.space.tight, paddingBottom: theme.ui.space.inline, paddingTop: theme.ui.space.tight }}>
      {items.slice(0, half).map(tab)}
      {center}
      {items.slice(half).map(tab)}
    </View>
  );
};
