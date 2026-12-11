import type { ReactNode } from 'react';
import { Image, Pressable, View } from 'react-native';
import { findIntent } from '../../engine/catalog';
import { fitnessCatalog } from '../../domain/fitness/catalog';
import { useApp } from '../../runtime/app-context';
import { useNav } from '../../runtime/router';
import { useTheme } from '../../runtime/theme';
import { Txt } from '../ui/primitives';
import { Icon, IconButton } from '../ui/kit';
import { SCREEN_RENDERERS } from '../registry';


export const labelOf = (intent: string): string => findIntent(fitnessCatalog, intent)?.label ?? intent;

/** Renders whatever archetype the spec chose for the current intent. */
export const CurrentScreen = () => {
  const { spec } = useApp();
  const { route } = useNav();
  const screen = spec.screens[route.intent];
  const Renderer = screen ? SCREEN_RENDERERS[screen.archetype] : undefined;
  if (!Renderer) return <Txt>Missing renderer for “{screen?.archetype ?? route.intent}”</Txt>;
  return <Renderer key={route.intent} />;
};

export const Brandmark = ({ size = 30 }: { size?: number }) => {
  const { logo, spec } = useApp();
  const theme = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.gap(2) }}>
      <Image source={logo} style={{ width: size, height: size, borderRadius: Math.min(theme.radius, size / 2) }} accessibilityLabel={`${spec.brand.name} logo`} />
      <Txt variant="title" style={{ fontSize: 18 }}>{spec.brand.name}</Txt>
    </View>
  );
};

export const ProfileButton = () => {
  const nav = useNav();
  return <IconButton icon="profile" label="Profile" tone="filled" onPress={() => nav.go('profile')} />;
};

export const BackButton = ({ label = 'Back' }: { label?: string }) => {
  const nav = useNav();
  const theme = useTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={nav.back} hitSlop={8} style={{ minHeight: theme.system.size.touch, flexDirection: 'row', alignItems: 'center', gap: 2, paddingRight: theme.gap(3) }}>
      <Icon name="back" size={24} color={theme.colors.accent} />
      <Txt color={theme.colors.accent} style={{ fontWeight: '600' }}>{label}</Txt>
    </Pressable>
  );
};

/** Top app bar: leading (brand or back), trailing actions. No border: content scrolls under a quiet bar. */
export const TopBar = ({ leading, trailing }: { leading: ReactNode; trailing?: ReactNode }) => {
  const theme = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: theme.gap(4), minHeight: 56, backgroundColor: theme.colors.bg }}>
      {leading}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.gap(1) }}>{trailing}</View>
    </View>
  );
};

/**
 * Bottom tab bar: line icons with labels (never icons alone), the selected tab
 * marked by a tinted pill behind its icon plus colour (not colour alone).
 */
export const TabBar = ({ items, center }: { items: { id: string; label: string; icon: string; active: boolean; onPress: () => void }[]; center?: ReactNode }) => {
  const theme = useTheme();
  const half = center ? Math.ceil(items.length / 2) : items.length;
  const pill = theme.system.intent.shape === 'sharp' ? theme.system.radius.md : 16;
  const tab = (it: (typeof items)[number]) => (
    <Pressable
      key={it.id}
      accessibilityRole="tab"
      accessibilityState={{ selected: it.active }}
      accessibilityLabel={it.label}
      onPress={it.onPress}
      style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 4, minHeight: theme.system.size.tabBar }}
    >
      <View style={{ width: 56, height: 32, borderRadius: pill, alignItems: 'center', justifyContent: 'center', backgroundColor: it.active ? theme.colors.accentSoft : 'transparent' }}>
        <Icon name={it.icon} size={22} color={it.active ? theme.colors.accent : theme.colors.textMuted} strokeWidth={it.active ? theme.system.iconStroke + 0.25 : theme.system.iconStroke} />
      </View>
      <Txt numberOfLines={1} style={{ fontSize: 11, lineHeight: 14, fontWeight: it.active ? '700' : '500', color: it.active ? theme.colors.text : theme.colors.textMuted }}>{it.label}</Txt>
    </Pressable>
  );
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: theme.colors.surface, borderTopWidth: 1, borderColor: theme.colors.border, paddingHorizontal: theme.gap(1), paddingBottom: theme.gap(2), paddingTop: theme.gap(1) }}>
      {items.slice(0, half).map(tab)}
      {center}
      {items.slice(half).map(tab)}
    </View>
  );
};
