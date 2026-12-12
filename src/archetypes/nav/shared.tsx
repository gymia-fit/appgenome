import { useEffect, useRef, type ReactNode } from 'react';
import { Animated, Easing, Image, Platform, Pressable, StyleSheet, View } from 'react-native';
import { findIntent } from '../../engine/catalog';
import { fitnessCatalog } from '../../domain/fitness/catalog';
import { useApp } from '../../runtime/app-context';
import { useNav } from '../../runtime/router';
import { useTheme } from '../../runtime/theme';
import { Txt } from '../ui/primitives';
import { Icon, IconButton } from '../ui/kit';
import { SCREEN_RENDERERS } from '../registry';


export const labelOf = (intent: string): string => findIntent(fitnessCatalog, intent)?.label ?? intent;

/**
 * Renders whatever archetype the spec chose for the current intent, with a
 * transition by depth: a pushed screen slides in from the side, a tab switch
 * cross-fades, going back fades (M3 transition patterns). Durations come from
 * the brand's motion; still brands, and members who ask the system for less
 * motion, get a cut.
 */
export const CurrentScreen = () => {
  const { spec } = useApp();
  const { route, depth } = useNav();
  const theme = useTheme();
  const screen = spec.screens[route.intent];
  const Renderer = screen ? SCREEN_RENDERERS[screen.archetype] : undefined;
  const key = `${route.intent}:${route.params?.id ?? ''}:${depth}`;
  const progress = useRef(new Animated.Value(1)).current;
  const lastDepth = useRef(depth);
  const kind = useRef<'push' | 'fade'>('fade');
  useEffect(() => {
    kind.current = depth > lastDepth.current ? 'push' : 'fade';
    lastDepth.current = depth;
    const t = theme.ui.transition;
    const ms = kind.current === 'push' ? t.push : t.fade;
    if (ms === 0) {
      progress.setValue(1);
      return;
    }
    progress.setValue(0);
    Animated.timing(progress, { toValue: 1, duration: ms, easing: Easing.out(Easing.cubic), useNativeDriver: Platform.OS !== 'web' }).start();
  }, [key, depth, progress, theme.ui.transition]);
  if (!Renderer) return <Txt>Missing renderer for “{screen?.archetype ?? route.intent}”</Txt>;
  const slide = kind.current === 'push' ? progress.interpolate({ inputRange: [0, 1], outputRange: [theme.ui.transition.distance, 0] }) : 0;
  return (
    <Animated.View style={{ flex: 1, opacity: progress, transform: [{ translateX: slide }] }}>
      <Renderer key={key} />
    </Animated.View>
  );
};

/** Logo and name in the top bar. Gene top-bar.brand: logo + name, or the name alone. */
export const Brandmark = () => {
  const { logo, spec } = useApp();
  const theme = useTheme();
  const size = theme.ui.brandmark;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.ui.space.inline }}>
      {theme.genes['top-bar']?.brand === 'name' ? null : (
        <Image source={logo} style={{ width: size, height: size, borderRadius: Math.min(theme.shape.tile, size / 2) }} accessibilityLabel={`${spec.brand.name} logo`} />
      )}
      <Txt variant="headline" style={{ fontFamily: theme.type.title.fontFamily, fontWeight: theme.type.title.fontWeight, textTransform: theme.type.title.textTransform }}>{spec.brand.name}</Txt>
    </View>
  );
};

export const ProfileButton = () => {
  const nav = useNav();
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

export const BackButton = ({ label = 'Back' }: { label?: string }) => {
  const nav = useNav();
  const theme = useTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={nav.back} hitSlop={theme.ui.space.inline} style={{ minHeight: theme.system.size.touch, flexDirection: 'row', alignItems: 'center', gap: theme.ui.space.hairline, paddingRight: theme.ui.space.stack }}>
      <Icon name="back" size="lg" color={theme.colors.accentText} />
      <Txt variant="headline" color={theme.colors.accentText}>{label}</Txt>
    </Pressable>
  );
};

/** Top app bar: leading (brand or back), trailing actions. No border: content scrolls under a quiet bar. */
export const TopBar = ({ leading, trailing }: { leading: ReactNode; trailing?: ReactNode }) => {
  const theme = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: theme.ui.space.gutter, minHeight: theme.ui.topBar, backgroundColor: theme.colors.bg }}>
      {leading}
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
export const TabBar = ({ items, center }: { items: { id: string; label: string; icon: string; active: boolean; onPress: () => void }[]; center?: ReactNode }) => {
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
      accessibilityState={{ selected: it.active }}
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
