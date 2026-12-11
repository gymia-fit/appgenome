import type { ReactNode } from 'react';
import { useEffect, useRef } from 'react';
import { Animated, Image, Pressable, View, type ImageSourcePropType, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import {
  Activity,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  Dumbbell,
  Ellipsis,
  Flame,
  HeartPulse,
  House,
  LayoutGrid,
  Megaphone,
  MessageCircle,
  Play,
  QrCode,
  ShoppingBag,
  Sparkles,
  TrendingUp,
  Trophy,
  User,
  Users,
  Utensils,
  X,
  Zap,
  type LucideIcon,
} from 'lucide-react-native';
import { useTheme } from '../../runtime/theme';
import { Txt } from './primitives';

/**
 * The modern layer on top of the primitives: one line-icon family at one
 * stroke weight (from the design system), icon buttons, section headers with
 * a way onward, list rows, a photo hero with a scrim, skeleton loading.
 */

export const ICONS: Record<string, LucideIcon> = {
  home: House,
  train: Dumbbell,
  progress: TrendingUp,
  community: Users,
  shop: ShoppingBag,
  profile: User,
  classes: CalendarDays,
  nutrition: Utensils,
  body: HeartPulse,
  coach: MessageCircle,
  session: Play,
  more: Ellipsis,
  menu: LayoutGrid,
  close: X,
  back: ChevronLeft,
  next: ChevronRight,
  clock: Clock,
  streak: Flame,
  pass: QrCode,
  news: Megaphone,
  challenge: Trophy,
  strength: Dumbbell,
  conditioning: Zap,
  mobility: Activity,
  flow: Sparkles,
};

export const Icon = ({ name, size, color, strokeWidth }: { name: string; size?: number; color?: string; strokeWidth?: number }) => {
  const theme = useTheme();
  const Glyph = ICONS[name] ?? Sparkles;
  const px = size ?? theme.system.size.icon;
  // Stroke scales with size so small icons don't look heavier than big ones.
  return <Glyph size={px} color={color ?? theme.colors.text} strokeWidth={strokeWidth ?? (theme.system.iconStroke * 24) / px} />;
};

/** Pressable that springs down a little under the finger (scale, never opacity alone). */
export const Pressy = ({
  children,
  onPress,
  style,
  accessibilityLabel,
  accessibilityRole = 'button',
  accessibilityState,
  outer,
}: {
  children: ReactNode;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  /** Layout of the touch area itself (width in a grid, flex in a row). */
  outer?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  accessibilityRole?: 'button' | 'link' | 'tab';
  accessibilityState?: { selected?: boolean };
}) => {
  const theme = useTheme();
  const scale = useRef(new Animated.Value(1)).current;
  const to = (v: number) =>
    theme.system.motion.short === 0
      ? scale.setValue(v)
      : Animated.spring(scale, { toValue: v, useNativeDriver: false, speed: 40, bounciness: 6 }).start();
  return (
    <Pressable
      onPress={onPress}
      onPressIn={() => to(0.97)}
      onPressOut={() => to(1)}
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel}
      accessibilityState={accessibilityState}
      style={outer}
    >
      <Animated.View style={[style, { transform: [{ scale }] }]}>{children}</Animated.View>
    </Pressable>
  );
};

/** Round icon-only button; always labelled, always a full touch target. */
export const IconButton = ({
  icon,
  label,
  onPress,
  tone = 'plain',
}: {
  icon: string;
  label: string;
  onPress: () => void;
  tone?: 'plain' | 'filled' | 'accent';
}) => {
  const theme = useTheme();
  const t = theme.system.size.touch;
  const bg = tone === 'accent' ? theme.colors.accent : tone === 'filled' ? theme.colors.surfaceAlt : 'transparent';
  const fg = tone === 'accent' ? theme.colors.onAccent : theme.colors.text;
  return (
    <Pressy onPress={onPress} accessibilityLabel={label} style={{ width: t - 4, height: t - 4, borderRadius: t, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name={icon} color={fg} size={22} />
    </Pressy>
  );
};

/** Tinted square holding an icon: the leading visual of a row or tile. */
export const IconTile = ({ icon, size = 40, tone = 'soft' }: { icon: string; size?: number; tone?: 'soft' | 'accent' | 'alt' }) => {
  const theme = useTheme();
  const bg = tone === 'accent' ? theme.colors.accent : tone === 'alt' ? theme.colors.surfaceAlt : theme.colors.accentSoft;
  const fg = tone === 'accent' ? theme.colors.onAccent : tone === 'alt' ? theme.colors.text : theme.colors.accent;
  return (
    <View style={{ width: size, height: size, borderRadius: Math.min(theme.system.radius.md + 2, size / 2), backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name={icon} color={fg} size={Math.round(size * 0.5)} />
    </View>
  );
};

/** Section title with an optional way onward ("See all ›"). */
export const SectionHeader = ({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) => {
  const theme = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: theme.gap(2) }}>
      <Txt variant="title" style={{ fontSize: Math.min(theme.type.title.fontSize ?? 20, 22), lineHeight: 28 }}>{title}</Txt>
      {action && onAction ? (
        <Pressable onPress={onAction} accessibilityRole="link" hitSlop={12} style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
          <Txt color={theme.colors.accent} style={{ fontWeight: '600' }}>{action}</Txt>
          <Icon name="next" size={16} color={theme.colors.accent} />
        </Pressable>
      ) : null}
    </View>
  );
};

/** One list row: leading visual, title + subtitle, trailing value, chevron when it goes somewhere. */
export const ListRow = ({
  leading,
  title,
  subtitle,
  trailing,
  onPress,
  last,
}: {
  leading?: ReactNode;
  title: string;
  subtitle?: string;
  trailing?: ReactNode;
  onPress?: () => void;
  last?: boolean;
}) => {
  const theme = useTheme();
  const body = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.gap(3), minHeight: subtitle ? theme.system.size.row2 : theme.system.size.row }}>
      {leading}
      {/* Inset separator: starts under the text, not under the leading visual (iOS list style). */}
      <View style={{ flex: 1, alignSelf: 'stretch', borderBottomWidth: last ? 0 : 1, borderColor: theme.colors.border, paddingVertical: theme.gap(3), flexDirection: 'row', alignItems: 'center', gap: theme.gap(2) }}>
        <View style={{ flex: 1, gap: 2 }}>
          <Txt numberOfLines={1} style={{ fontWeight: '600' }}>{title}</Txt>
          {subtitle ? <Txt muted numberOfLines={1} style={{ fontSize: 14, lineHeight: 20 }}>{subtitle}</Txt> : null}
        </View>
        {trailing}
        {onPress ? <Icon name="next" size={18} color={theme.colors.textMuted} /> : null}
      </View>
    </View>
  );
  return onPress ? <Pressy onPress={onPress} accessibilityLabel={title}>{body}</Pressy> : body;
};

/** A date tile: weekday over day number, for schedule rows. */
export const DateTile = ({ iso }: { iso: string }) => {
  const theme = useTheme();
  const d = new Date(iso);
  return (
    <View style={{ width: 48, height: 52, borderRadius: theme.system.radius.md + 2, backgroundColor: theme.colors.accentSoft, alignItems: 'center', justifyContent: 'center' }}>
      <Txt style={{ fontSize: 11, lineHeight: 14, fontWeight: '700', color: theme.colors.accent, textTransform: 'uppercase' }}>{d.toLocaleDateString('en', { weekday: 'short' })}</Txt>
      <Txt style={{ fontSize: 20, lineHeight: 24, fontWeight: '800', color: theme.colors.accent }}>{d.getDate()}</Txt>
    </View>
  );
};

/** Bottom-up scrim so white text is always readable over any photo. */
const Scrim = ({ strength = 0.75 }: { strength?: number }) => (
  <Svg style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} width="100%" height="100%" preserveAspectRatio="none">
    <Defs>
      <LinearGradient id="scrim" x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0.2" stopColor="#000" stopOpacity="0" />
        <Stop offset="1" stopColor="#000" stopOpacity={strength} />
      </LinearGradient>
    </Defs>
    <Rect x="0" y="0" width="100%" height="100%" fill="url(#scrim)" />
  </Svg>
);

/** Full-bleed photo card with text on a scrim and one action. */
export const PhotoHero = ({
  photo,
  eyebrow,
  title,
  meta,
  cta,
  onPress,
  height = 260,
}: {
  photo: ImageSourcePropType;
  eyebrow?: string;
  title: string;
  meta?: string;
  cta?: string;
  onPress?: () => void;
  height?: number;
}) => {
  const theme = useTheme();
  return (
    <Pressy onPress={onPress} accessibilityLabel={cta ? `${cta}: ${title}` : title} style={{ height, borderRadius: theme.system.radius.xl + 4, overflow: 'hidden', backgroundColor: theme.colors.surfaceAlt }}>
      <Image source={photo} style={{ position: 'absolute', width: '100%', height: '100%' }} resizeMode="cover" accessibilityIgnoresInvertColors />
      <Scrim />
      <View style={{ flex: 1, justifyContent: 'flex-end', padding: theme.gap(5), gap: theme.gap(1.5) }}>
        {eyebrow ? (
          <View style={{ alignSelf: 'flex-start', backgroundColor: '#ffffff26', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 }}>
            <Txt style={{ color: '#fff', fontSize: 12, lineHeight: 16, fontWeight: '700' }}>{eyebrow}</Txt>
          </View>
        ) : null}
        <Txt variant="display" color="#fff" numberOfLines={2} style={{ fontSize: Math.min(theme.type.display.fontSize ?? 32, 32), lineHeight: Math.min(theme.type.display.lineHeight ?? 38, 38) }}>{title}</Txt>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: theme.gap(3) }}>
          {meta ? <Txt style={{ color: '#ffffffd9', flex: 1 }} numberOfLines={1}>{meta}</Txt> : <View />}
          {cta ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: theme.colors.accent, borderRadius: 999, paddingHorizontal: theme.gap(4), height: 44 }}>
              <Icon name="session" size={16} color={theme.colors.onAccent} />
              <Txt style={{ color: theme.colors.onAccent, fontWeight: '700' }}>{cta}</Txt>
            </View>
          ) : null}
        </View>
      </View>
    </Pressy>
  );
};

/** Grey placeholders shaped like the page, pulsing gently, instead of "Loading…". */
export const Skeleton = ({ blocks = [220, 96, 96, 140] }: { blocks?: number[] }) => {
  const theme = useTheme();
  const pulse = useRef(new Animated.Value(0.5)).current;
  useEffect(() => {
    if (theme.system.motion.long === 0) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: false }),
        Animated.timing(pulse, { toValue: 0.5, duration: 700, useNativeDriver: false }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse, theme.system.motion.long]);
  return (
    <View accessibilityLabel="Loading" style={{ flex: 1, backgroundColor: theme.colors.bg, padding: theme.gap(4), gap: theme.gap(4) }}>
      <Animated.View style={{ opacity: pulse, gap: theme.gap(4) }}>
        <View style={{ width: '45%', height: 14, borderRadius: 7, backgroundColor: theme.colors.surfaceAlt }} />
        <View style={{ width: '70%', height: 28, borderRadius: 8, backgroundColor: theme.colors.surfaceAlt }} />
        {blocks.map((h, i) => (
          <View key={i} style={{ height: h, borderRadius: theme.system.radius.lg, backgroundColor: theme.colors.surfaceAlt }} />
        ))}
      </Animated.View>
    </View>
  );
};

/** Screen title block: big title, optional muted line above (date / context). */
export const ScreenTitle = ({ title, overline, right }: { title: string; overline?: string; right?: ReactNode }) => {
  const theme = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: theme.gap(3) }}>
      <View style={{ flex: 1, gap: 2 }}>
        {overline ? <Txt muted style={{ fontSize: 14, lineHeight: 20, fontWeight: '600' }}>{overline}</Txt> : null}
        <Txt variant="display" numberOfLines={2} style={{ fontSize: Math.min(theme.type.display.fontSize ?? 32, 34), lineHeight: Math.min(theme.type.display.lineHeight ?? 40, 40) }}>{title}</Txt>
      </View>
      {right}
    </View>
  );
};

export const todayLine = (now = new Date()): string => now.toLocaleDateString('en', { weekday: 'long', day: 'numeric', month: 'long' });
