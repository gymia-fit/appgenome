import { Image, Pressable, View } from 'react-native';
import { findIntent } from '../../engine/catalog';
import { fitnessCatalog } from '../../domain/fitness/catalog';
import { useApp } from '../../runtime/app-context';
import { useNav } from '../../runtime/router';
import { useTheme } from '../../runtime/theme';
import { Txt } from '../ui/primitives';
import { SCREEN_RENDERERS } from '../registry';

export const GLYPHS: Record<string, string> = {
  home: '⌂',
  train: '◆',
  progress: '▲',
  community: '●',
  shop: '■',
  profile: '◉',
  classes: '◷',
  nutrition: '◐',
  body: '◍',
  coach: '✉',
};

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
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Profile"
      onPress={() => nav.go('profile')}
      style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: theme.colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' }}
    >
      <Txt>{GLYPHS.profile}</Txt>
    </Pressable>
  );
};

export const BackButton = ({ label = 'Back' }: { label?: string }) => {
  const nav = useNav();
  const theme = useTheme();
  return (
    <Pressable accessibilityRole="button" onPress={nav.back} style={{ minHeight: theme.system.size.touch, justifyContent: 'center', paddingRight: theme.gap(3) }}>
      <Txt color={theme.colors.accent} style={{ fontWeight: '700' }}>← {label}</Txt>
    </Pressable>
  );
};
