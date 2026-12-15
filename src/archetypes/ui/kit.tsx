import type { ReactNode } from 'react';
import { useUsageReport } from '../../runtime/design-registry';
import { createContext, memo, useContext, useEffect, useId, useRef } from 'react';
import { useInk } from './ink';
import { Animated, Image, Pressable, StyleSheet, View, type ImageSourcePropType, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import {
  Activity,
  CircleEllipsis,
  CircleUser,
  Grid2x2,
  MessageSquare,
  SquareUser,
  UsersRound,
  Heart,
  Star,
  Trash2,
  Share2,
  Pencil,
  ChevronDown,
  CircleAlert,
  CircleCheck,
  Info,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
  Search,
  Backpack,
  CupSoda,
  Shirt,
  Ticket,
  CalendarDays,
  Check,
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
  TrendingDown,
  Award,
  Medal,
  Bell,
  MapPin,
  Timer,
  Repeat,
  Trophy,
  User,
  Users,
  Utensils,
  X,
  Zap,
  Settings,
  SlidersHorizontal,
  ShoppingCart,
  Tag,
  Truck,
  CreditCard,
  List,
  Inbox,
  Flag,
  ImageIcon,
  Copy,
  Package,
  Briefcase,
  MessageCircleMore,
  MessageSquareText,
  MessagesSquare,
  UserRound,
  EllipsisVertical,
  LayoutDashboard,
  ChartLine,
  ChartColumn,
  Store,
  CalendarCheck,
  Calendar,
  ArrowLeft,
  ArrowRight,
  CirclePlay,
  CircleX,
  BellRing,
  Cog,
  Settings2,
  Trash,
  Newspaper,
  UtensilsCrossed,
  type LucideIcon,
} from 'lucide-react-native';
import { iconStrokeOf, type GLYPH_STYLES, type GlyphMeaning } from '../../engine/behaviour';
import { useTheme } from '../../runtime/theme';
import { Tap, Txt } from './primitives';
import { framesOf, framesStyle, NATIVE_DRIVER, Selectable } from './motion';
import { usePressFeedback } from './press';

/**
 * The modern layer on top of the primitives: one line-icon family at one
 * stroke weight (from the design system), icon buttons, section headers with
 * a way onward, list rows, a photo hero with a scrim, skeleton loading.
 *
 * No component here holds a number or a colour of its own: sizes, spacing and
 * colours come from theme.ui (design-rules.ts), and every visual variant (row
 * dividers, hero layout, tile shape…) comes from the app's component genome
 * (theme.genes, engine/components.ts). Shuffle changes the genome, never this file.
 */

export type IconSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'hero';

export const ICONS = {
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
  chat: MessageCircle,
  session: Play,
  more: Ellipsis,
  menu: LayoutGrid,
  close: X,
  back: ChevronLeft,
  next: ChevronRight,
  check: Check,
  clock: Clock,
  streak: Flame,
  pass: QrCode,
  news: Megaphone,
  challenge: Trophy,
  strength: Dumbbell,
  conditioning: Zap,
  mobility: Activity,
  flow: Sparkles,
  // Controls.
  search: Search,
  expand: ChevronDown,
  plus: Plus,
  star: Star,
  heart: Heart,
  delete: Trash2,
  share: Share2,
  edit: Pencil,
  minus: Minus,
  /** Open full screen. */
  fit: Maximize2,
  /** Leave full screen. */
  shrink: Minimize2,
  info: Info,
  success: CircleCheck,
  danger: CircleAlert,
  'trend-up': TrendingUp,
  'trend-down': TrendingDown,
  award: Award,
  record: Medal,
  bell: Bell,
  place: MapPin,
  timer: Timer,
  program: Repeat,
  // Shop product kinds (the catalogue's `tag`).
  'product-pass': Ticket,
  'product-fuel': CupSoda,
  'product-gear': Backpack,
  'product-merch': Shirt,
  // Common app glyphs.
  settings: Settings,
  filter: SlidersHorizontal,
  cart: ShoppingCart,
  bag: ShoppingBag,
  tag: Tag,
  truck: Truck,
  parcel: Package,
  card: CreditCard,
  list: List,
  inbox: Inbox,
  flag: Flag,
  image: ImageIcon,
  copy: Copy,
  trash: Trash2,
  calendar: CalendarDays,
  work: Briefcase,
} as const satisfies Record<string, LucideIcon>;

/** A built-in glyph's name. A typo fails to compile. */
export type IconName = keyof typeof ICONS;
/**
 * A name that comes from data (a catalogue intent, a product tag), not from code.
 * It is not checked when compiling; Icon warns in development when it has no glyph.
 */
export const namedIcon = (name: string): IconName => name as IconName;

/** A built-in name, or any lucide glyph (drawn with the brand's stroke, ends and size like the built-ins). */
export type IconSource = IconName | LucideIcon;

/**
 * Every drawing of every glyph gene (engine/behaviour.ts GLYPH_STYLES). The
 * type demands one component per option, so a new option fails to compile
 * until it is drawn here.
 */
export const GLYPH_FORMS: { readonly [M in GlyphMeaning]: Readonly<Record<(typeof GLYPH_STYLES)[M][number], LucideIcon>> } = {
  chat: { bubble: MessageCircle, square: MessageSquare, dots: MessageCircleMore, text: MessageSquareText, pair: MessagesSquare },
  profile: { plain: User, soft: UserRound, circle: CircleUser, square: SquareUser },
  people: { plain: Users, soft: UsersRound },
  more: { dots: Ellipsis, vertical: EllipsisVertical, circle: CircleEllipsis, grid: Grid2x2 },
  home: { house: House, dashboard: LayoutDashboard },
  progress: { trend: TrendingUp, line: ChartLine, bars: ChartColumn },
  shop: { bag: ShoppingBag, store: Store, cart: ShoppingCart },
  classes: { days: CalendarDays, check: CalendarCheck, plain: Calendar },
  arrows: { chevron: ChevronLeft, arrow: ArrowLeft },
  play: { plain: Play, circle: CirclePlay },
  close: { plain: X, circle: CircleX },
  alerts: { bell: Bell, ring: BellRing },
  settings: { gear: Settings, cog: Cog, sliders: Settings2 },
  delete: { lid: Trash2, plain: Trash },
  news: { megaphone: Megaphone, paper: Newspaper },
  nutrition: { fork: Utensils, crossed: UtensilsCrossed },
};

/** The forward partner of a back glyph (the arrows gene draws both). */
const FORWARD = new Map<LucideIcon, LucideIcon>([
  [ChevronLeft, ChevronRight],
  [ArrowLeft, ArrowRight],
]);

/** Which glyph gene draws each built-in name. Names not listed keep their one glyph in every brand. */
export const GLYPH_OF: Readonly<Partial<Record<IconName, GlyphMeaning>>> = {
  coach: 'chat',
  chat: 'chat',
  profile: 'profile',
  community: 'people',
  more: 'more',
  home: 'home',
  progress: 'progress',
  shop: 'shop',
  classes: 'classes',
  calendar: 'classes',
  back: 'arrows',
  next: 'arrows',
  session: 'play',
  close: 'close',
  bell: 'alerts',
  settings: 'settings',
  delete: 'delete',
  trash: 'delete',
  news: 'news',
  nutrition: 'nutrition',
};

/**
 * The glyph a brand draws for a name: the option its genome chose for that
 * meaning (unknown options fall back to the built-in drawing, so a spec from a
 * newer library still renders).
 */
export const brandGlyph = (name: IconName, glyphs: Readonly<Record<string, string>> | undefined): LucideIcon => {
  const meaning = GLYPH_OF[name];
  const option = meaning ? glyphs?.[meaning] : undefined;
  const form = meaning && option ? (GLYPH_FORMS[meaning] as Readonly<Record<string, LucideIcon>>)[option] : undefined;
  if (!form) return ICONS[name];
  return name === 'next' ? (FORWARD.get(form) ?? ICONS.next) : form;
};

/** The glyph for a source: a passed component as is, a name through the brand's glyph genes, then the built-in set. */
const glyphOf = (source: IconSource, glyphs: Readonly<Record<string, string>> | undefined): LucideIcon => {
  if (typeof source !== 'string') return source;
  const glyph = source in ICONS ? brandGlyph(source, glyphs) : undefined;
  if (glyph) return glyph;
  // Only reachable from untyped callers (data, JS): say so in development and still draw something.
  if (__DEV__) console.warn(`appgenome: no icon named "${String(source)}"; pass an IconName or a lucide icon.`);
  return Sparkles;
};

export const Icon = memo(
  ({ name, size = 'lg', px, color, fill, strokeWidth }: { name: IconSource; size?: IconSize; px?: number; color?: string; /** Fills the glyph's shape (a saved heart, an on star). */ fill?: string; strokeWidth?: number }) => {
    const theme = useTheme();
    const ink = useInk();
    const style = theme.genes.icon;
    const Glyph = glyphOf(name, theme.genes.glyph);
    const s = px ?? theme.ui.icon[size];
    const square = style?.ends === 'square';
    // Stroke scales with size so small icons don't look heavier than big ones; the weight gene sets its base.
    return (
      <Glyph
        size={s}
        color={color ?? ink?.text ?? theme.colors.onSurface}
        fill={fill ?? 'none'}
        strokeWidth={strokeWidth ?? (iconStrokeOf(theme.system.iconStroke, style?.weight) * theme.ui.icon.lg) / s}
        strokeLinecap={square ? 'square' : 'round'}
        strokeLinejoin={square ? 'miter' : 'round'}
      />
    );
  },
);
Icon.displayName = 'Icon';

/** A colour from the data (a product colourway) as a small dot; a hairline ring keeps pale colours visible. */
export const Swatch = memo(({ color }: { color: string }) => {
  const theme = useTheme();
  const size = theme.ui.icon.xs;
  // A swatch shows a colour as data (a series, a sample), so the off-palette rule passes it by.
  return <View {...({ dataSet: { agSeries: '1' } } as object)} style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color, borderWidth: StyleSheet.hairlineWidth, borderColor: theme.system.border.strong }} />;
});
Swatch.displayName = 'Swatch';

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
  /** `selected` for a choice among several; `pressed` for a toggle button (on or off); `checked` for a done mark. */
  accessibilityState?: { selected?: boolean; pressed?: boolean; checked?: boolean };
}) => {
  const theme = useTheme();
  // 0 at rest, 1 pressed; the brand's press style (shrink, dim, sink) maps it.
  const pressed = useRef(new Animated.Value(0)).current;
  const feedback = usePressFeedback();
  const spring = theme.ui.spring;
  const to = (v: number) =>
    spring.speed === 0 ? pressed.setValue(v) : Animated.spring(pressed, { toValue: v, useNativeDriver: NATIVE_DRIVER, ...spring }).start();
  return (
    <Pressable
      {...feedback.props}
      onPress={onPress}
      onPressIn={() => to(1)}
      onPressOut={() => to(0)}
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel}
      // A link marks the page you are on with aria-current (MDN); tabs and choices use aria-selected.
      aria-selected={accessibilityRole === 'link' ? undefined : accessibilityState?.selected}
      aria-current={accessibilityRole === 'link' && accessibilityState?.selected ? 'page' : undefined}
      aria-pressed={accessibilityState?.pressed}
      aria-checked={accessibilityState?.checked}
      style={[feedback.style, outer]}
    >
      <Animated.View style={[style, framesStyle(pressed, framesOf(theme, 'press', 0))]}>{children}</Animated.View>
    </Pressable>
  );
};

/**
 * Round icon-only button; always labelled, always a full touch target. With
 * `selected` it is a toggle (a wishlist heart): on, the glyph is filled in the
 * accent (or `selectedIcon` is drawn instead), and screen readers hear it as
 * pressed. Leave `selected` out for a plain button.
 */
/** True inside a top bar (TopBar provides it): IconButton then draws as the platform's bar allows. */
export const BarContext = createContext(false);

export type IconButtonTone = 'plain' | 'filled' | 'accent' | 'media' | 'tint';

/**
 * How a button in a top bar may be drawn (rule platform-top-bar-action). No
 * bar draws a filled accent circle: the main action is a plain glyph in the
 * accent (HIG bar button, M3 standard icon button). iOS and Android bars hold
 * plain glyphs only; the web may keep a quiet filled circle.
 */
export const barTone = (tone: IconButtonTone, platform: string): IconButtonTone =>
  tone === 'accent' ? 'tint' : tone === 'filled' && platform !== 'web' ? 'plain' : tone;

export const IconButton = ({
  icon,
  label,
  onPress,
  tone: given = 'plain',
  selected,
  selectedIcon,
}: {
  icon: IconSource;
  label: string;
  onPress: () => void;
  /** `tint`: no fill, the glyph in the accent. In a top bar the platform decides (barTone). */
  tone?: IconButtonTone;
  /** On or off. Makes it a toggle button (`aria-pressed`). */
  selected?: boolean;
  /** Drawn while selected instead of filling `icon`. */
  selectedIcon?: IconSource;
}) => {
  const theme = useTheme();
  const inBar = useContext(BarContext);
  const tone = inBar ? barTone(given, theme.platform) : given;
  const t = Math.max(theme.system.size.touch - theme.ui.space.tight, theme.ui.hit);
  const bg = { accent: theme.colors.brand, filled: theme.colors.surfaceSunken, media: theme.ui.media.chip, plain: 'transparent', tint: 'transparent' }[tone];
  const fg = tone === 'accent' ? theme.colors.onBrand : tone === 'media' ? theme.ui.media.onMedia : tone === 'tint' ? theme.colors.brandText : theme.colors.onSurface;
  // On: the accent's text tone on quiet fills, the button's own ink on accent and media fills.
  const on = tone === 'accent' || tone === 'media' ? fg : theme.colors.brandText;
  return (
    <Pressy
      onPress={onPress}
      accessibilityLabel={label}
      accessibilityState={selected === undefined ? undefined : { pressed: selected }}
      style={{ width: t, height: t, borderRadius: t / 2, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}
    >
      <Selectable on={!!selected}>
        {selected && selectedIcon ? (
          <Icon name={selectedIcon} color={on} size="lg" />
        ) : (
          <Icon name={icon} color={selected ? on : fg} fill={selected ? on : undefined} size="lg" />
        )}
      </Selectable>
    </Pressy>
  );
};

/**
 * The leading visual of a row or tile. Genes: shape (squircle / circle / square)
 * and fill (soft tint, solid accent, outline). `tone` overrides the fill for
 * special cases (an alt tile on a tinted card).
 */
export const IconTile = memo(({ icon, large, tone }: { icon: IconSource; large?: boolean; tone?: 'soft' | 'accent' | 'alt' }) => {
  const theme = useTheme();
  const size = large ? theme.ui.avatar.lg : theme.ui.leading;
  const fill = tone === 'accent' ? 'solid' : tone === 'alt' ? 'alt' : tone === 'soft' ? 'soft' : theme.genes['icon-tile']?.fill ?? 'soft';
  const bg = { solid: theme.colors.brand, alt: theme.colors.surfaceSunken, outline: 'transparent', soft: theme.colors.brandContainer }[fill] ?? theme.colors.brandContainer;
  const fg = fill === 'solid' ? theme.colors.onBrand : fill === 'alt' ? theme.colors.onSurface : theme.colors.brandText;
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: large ? Math.min(size / 2, theme.shape.tile * 2) : theme.shape.tile,
        backgroundColor: bg,
        borderWidth: fill === 'outline' ? theme.system.border.width || StyleSheet.hairlineWidth : 0,
        borderColor: theme.colors.brand,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Icon name={icon} color={fg} size={large ? 'hero' : 'md'} />
    </View>
  );
});
IconTile.displayName = 'IconTile';

/**
 * Section title with an optional way onward. Genes: the label style (text.label:
 * caps label or title) and the action (link text + chevron, or a lone chevron).
 */
export const SectionHeader = ({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) => {
  useUsageReport('section-header', { title });
  const theme = useTheme();
  const caps = theme.genes.text?.label === 'caps';
  const chevronOnly = theme.genes['section-header']?.action === 'chevron';
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: theme.ui.space.inline }}>
      <Txt variant={caps ? 'label' : 'title'}>{title}</Txt>
      {action && onAction ? (
        <Tap onPress={onAction} role="link" label={action} align="flex-end">
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.ui.space.hairline }}>
            {chevronOnly ? null : <Txt variant="headline" color={theme.colors.brandText}>{action}</Txt>}
            <Icon name="next" size={chevronOnly ? 'md' : 'sm'} color={theme.colors.brandText} />
          </View>
        </Tap>
      ) : null}
    </View>
  );
};

/**
 * One list row: leading visual, title + subtitle, trailing value, chevron when it
 * goes somewhere. Genes: divider (inset under the text, full width, or none) and
 * trailing (chevron or none).
 */
/** react-native-web writes dataSet as data-*: the design check finds a row's leading visual (rule list-leading-gap). */
const LEAD_DATA = { dataSet: { agLead: 'row' } } as const;
/** Marks a hero or banner block for the design check (rule stacked-banners). */
const HERO_DATA = { dataSet: { agBlock: 'hero' } } as const;

export const ListRow = ({
  leading,
  leadingControl,
  title,
  subtitle,
  trailing,
  onPress,
  last,
  done,
  accessibilityLabel,
}: {
  leading?: ReactNode;
  /**
   * A control at the start of the row (a checkbox): it sits beside the row's own
   * button, not inside it, so each tap lands on one control (rule nested-pressable).
   */
  leadingControl?: ReactNode;
  title: string;
  subtitle?: string;
  trailing?: ReactNode;
  onPress?: () => void;
  last?: boolean;
  /** Finished (a completed task): the title is struck through and muted, and the row reads as checked. */
  done?: boolean;
  /** What a screen reader says for the row (e.g. title and subtitle). Defaults to the title. */
  accessibilityLabel?: string;
}) => {
  const theme = useTheme();
  const divider = theme.genes['list-row']?.divider ?? 'inset';
  const line = last || divider === 'none' ? 0 : StyleSheet.hairlineWidth;
  const chevron = onPress && theme.genes['list-row']?.trailing !== 'none';
  const body = (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: theme.ui.space.stack,
        minHeight: subtitle ? theme.system.size.row2 : theme.system.size.row,
        borderBottomWidth: divider === 'full' ? line : 0,
        borderColor: theme.colors.outline,
      }}
    >
      {/* The leading visual keeps a tight inset above and below, so tiles in neighbouring rows never touch (rule list-leading-gap). */}
      {leading ? <View {...LEAD_DATA} style={{ paddingVertical: theme.ui.space.tight }}>{leading}</View> : null}
      {/* Inset divider starts under the text, not under the leading visual (iOS list style). */}
      <View
        style={{
          flex: 1,
          alignSelf: 'stretch',
          borderBottomWidth: divider === 'inset' ? line : 0,
          borderColor: theme.colors.outline,
          paddingVertical: theme.ui.space.stack,
          flexDirection: 'row',
          alignItems: 'center',
          gap: theme.ui.space.inline,
        }}
      >
        <View style={{ flex: 1, gap: theme.ui.space.hairline }}>
          <Txt variant="headline" numberOfLines={1} color={done ? theme.colors.onSurfaceMuted : undefined} style={done ? { textDecorationLine: 'line-through' } : undefined}>
            {title}
          </Txt>
          {/* Two lines before it is cut: a row's second fact ("Groceries · Joint account") must not
              have to be deleted to pass the truncation rule. */}
          {subtitle ? <Txt variant="caption" numberOfLines={2}>{subtitle}</Txt> : null}
        </View>
        {trailing}
        {chevron ? <Icon name="next" size="md" color={theme.colors.onSurfaceMuted} /> : null}
      </View>
    </View>
  );
  // The title alone by default (what callers have always matched on); pass a label to have the subtitle read too.
  const name = accessibilityLabel ?? title;
  const state = done === undefined ? undefined : { checked: done };
  if (leadingControl) {
    return (
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.ui.space.stack }}>
        {leadingControl}
        <View style={{ flex: 1 }}>
          <ListRow title={title} subtitle={subtitle} trailing={trailing} onPress={onPress} last={last} done={done} accessibilityLabel={accessibilityLabel} leading={leading} />
        </View>
      </View>
    );
  }
  return onPress ? (
    <Pressy onPress={onPress} accessibilityLabel={name} accessibilityState={state}>
      {body}
    </Pressy>
  ) : (
    <View accessible={accessibilityLabel !== undefined || done !== undefined} accessibilityLabel={accessibilityLabel !== undefined || done !== undefined ? name : undefined} aria-checked={done}>
      {body}
    </View>
  );
};

/**
 * A group of list rows. The brand's `group` gene draws it edge to edge between
 * two hairlines (M3 lists), or as a rounded card inset from the page edges
 * (iOS inset grouped). An optional title sits above it, like a section label.
 */
export const ListGroup = ({ title, children }: { title?: string; children: ReactNode }) => {
  const theme = useTheme();
  const inset = theme.genes['list-row']?.group === 'inset';
  return (
    <View accessibilityRole={title ? 'list' : undefined} accessibilityLabel={title} style={{ gap: theme.ui.space.tight }}>
      {title ? <Txt variant="label" style={{ paddingHorizontal: inset ? theme.ui.space.inset : 0 }}>{title}</Txt> : null}
      <View
        style={
          inset
            ? [{ borderRadius: theme.shape.surface, paddingHorizontal: theme.ui.space.inset, overflow: 'hidden' }, theme.surface(1)]
            : { borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: theme.colors.outline }
        }
      >
        {children}
      </View>
    </View>
  );
};

/** A date tile for schedule rows. Genes: stacked (tinted) or badge (accent fill). */
export const DateTile = memo(({ iso }: { iso: string }) => {
  const theme = useTheme();
  const d = new Date(iso);
  const badge = theme.genes['date-tile']?.layout === 'badge';
  const fg = badge ? theme.colors.onBrand : theme.colors.brandText;
  return (
    <View
      style={{
        width: theme.ui.leading,
        height: theme.ui.leading,
        borderRadius: theme.shape.tile,
        backgroundColor: badge ? theme.colors.brand : theme.colors.brandContainer,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Txt variant="micro" color={fg} style={{ textTransform: 'uppercase' }}>{d.toLocaleDateString('en', { weekday: 'short' })}</Txt>
      <Txt variant="headline" color={fg} style={{ fontWeight: theme.ui.weight.heavy }}>{d.getDate()}</Txt>
    </View>
  );
});
DateTile.displayName = 'DateTile';

/** Scrim so on-media text is always readable over any photo: a bottom gradient or a solid band. */
const Scrim = ({ band }: { band: boolean }) => {
  const theme = useTheme();
  const m = theme.ui.media;
  // One id per hero: two heroes on a web page must not share a gradient.
  const id = `scrim${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  if (band) return <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: theme.ui.overlay }} />;
  return (
    <Svg style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} width="100%" height="100%" preserveAspectRatio="none">
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0.2" stopColor={m.scrim} stopOpacity="0" />
          <Stop offset="1" stopColor={m.scrim} stopOpacity={m.scrimStrength} />
        </LinearGradient>
      </Defs>
      <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id})`} />
    </Svg>
  );
};

/**
 * Full-bleed photo card with text on a scrim and one action. Genes: align
 * (bottom-left or centred), scrim (gradient or band), aspect (wide or tall).
 * Uses the button and chip genes for its action and eyebrow.
 */
export const PhotoHero = ({
  photo,
  eyebrow,
  title,
  meta,
  cta,
  onPress,
}: {
  photo: ImageSourcePropType;
  eyebrow?: string;
  title: string;
  meta?: string;
  cta?: string;
  onPress?: () => void;
}) => {
  useUsageReport('photo-hero', { cta: cta ?? '', hasPress: onPress ? 1 : 0 });
  const theme = useTheme();
  const g = theme.genes['photo-hero'] ?? {};
  const centre = g.align === 'center';
  const m = theme.ui.media;
  const ctaIcon = theme.genes.button?.icon !== 'none';
  return (
    <Pressy
      onPress={onPress}
      accessibilityLabel={cta ? `${cta}: ${title}` : title}
      style={{
        aspectRatio: g.aspect === 'tall' ? theme.ui.heroAspect.tall : theme.ui.heroAspect.wide,
        borderRadius: theme.shape.surface,
        overflow: 'hidden',
        // The hero's words are light: before the photo loads (or if it never does) they sit on the scrim's dark, never on a light page.
        backgroundColor: m.scrim,
      }}
    >
      <View {...HERO_DATA} pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />
      {/* The backdrop of the hero's own words (its label says what it is): decoration (rule image-alt). */}
      <Image source={photo} style={{ position: 'absolute', width: '100%', height: '100%' }} resizeMode="cover" accessibilityIgnoresInvertColors aria-hidden />
      <Scrim band={g.scrim === 'band'} />
      <View style={{ flex: 1, justifyContent: centre ? 'center' : 'flex-end', alignItems: centre ? 'center' : 'stretch', padding: theme.ui.space.section, gap: theme.ui.space.inline }}>
        {eyebrow ? (
          <View style={{ alignSelf: centre ? 'center' : 'flex-start', backgroundColor: m.chip, borderRadius: theme.shape.chip, paddingHorizontal: theme.ui.space.inline, paddingVertical: theme.ui.space.tight }}>
            <Txt variant="caption" color={m.onMedia} style={{ fontWeight: theme.ui.weight.bold }}>{eyebrow}</Txt>
          </View>
        ) : null}
        <Txt variant="display" color={m.onMedia} numberOfLines={2} style={centre ? { textAlign: 'center' } : null}>{title}</Txt>
        <View style={{ flexDirection: centre ? 'column' : 'row', alignItems: 'center', justifyContent: 'space-between', gap: theme.ui.space.stack }}>
          {meta ? <Txt color={m.onMediaMuted} style={centre ? null : { flex: 1 }} numberOfLines={1}>{meta}</Txt> : <View />}
          {cta ? (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: theme.ui.space.inline,
                backgroundColor: theme.colors.brand,
                borderRadius: theme.shape.button,
                paddingHorizontal: theme.ui.space.inset,
                height: theme.system.size.touch,
                ...theme.lift('glow'),
              }}
            >
              {ctaIcon ? <Icon name="session" size="sm" color={theme.colors.onBrand} /> : null}
              <Txt variant="headline" color={theme.colors.onBrand}>{cta}</Txt>
            </View>
          ) : null}
        </View>
      </View>
    </Pressy>
  );
};

/** What a placeholder block stands for, so its size comes from the same tokens as the real thing. */
export type SkeletonBlock = 'hero' | 'row' | 'card' | 'chart';

/** Placeholders shaped like the page, pulsing gently, instead of "Loading…". */
export const Skeleton = ({ blocks = ['hero', 'row', 'row', 'card'] }: { blocks?: SkeletonBlock[] }) => {
  const theme = useTheme();
  const u = theme.ui;
  const pulse = useRef(new Animated.Value(u.skeleton.min)).current;
  useEffect(() => {
    if (u.skeleton.pulse === 0 || theme.genes.skeleton?.shimmer === 'still') return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: u.skeleton.max, duration: u.skeleton.pulse, useNativeDriver: NATIVE_DRIVER }),
        Animated.timing(pulse, { toValue: u.skeleton.min, duration: u.skeleton.pulse, useNativeDriver: NATIVE_DRIVER }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse, u.skeleton, theme.genes.skeleton?.shimmer]);
  const height: Record<SkeletonBlock, number> = {
    hero: u.orb.core,
    row: theme.system.size.row2 + 2 * u.space.stack,
    card: u.chart.md + 2 * theme.system.inset,
    chart: u.chart.md,
  };
  const square = theme.genes.skeleton?.ends === 'square';
  const line = (fraction: `${number}%`, h: number) => (
    <View style={{ width: fraction, height: h, borderRadius: square ? theme.system.radius.sm : h / 2, backgroundColor: theme.colors.surfaceSunken }} />
  );
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel="Loading" aria-busy style={{ flex: 1, backgroundColor: theme.colors.bg, padding: u.space.gutter, gap: u.space.inset }}>
      <Animated.View style={{ opacity: theme.genes.skeleton?.shimmer === 'still' ? u.skeleton.max : pulse, gap: u.space.inset }}>
        {line('45%', theme.type.caption.lineHeight as number)}
        {line('70%', theme.type.display.lineHeight as number)}
        {blocks.map((b, i) => (
          <View key={i} style={{ height: height[b], borderRadius: theme.shape.surface, backgroundColor: theme.colors.surfaceSunken }} />
        ))}
      </Animated.View>
    </View>
  );
};

/** Screen title block: big title, optional muted line above (date / context). */
export const ScreenTitle = ({ title, overline, right }: { title: string; overline?: string; right?: ReactNode }) => {
  const theme = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: theme.ui.space.stack }}>
      <View style={{ flex: 1, gap: theme.ui.space.hairline }}>
        {overline ? <Txt variant="caption" style={{ fontWeight: theme.ui.weight.strong }}>{overline}</Txt> : null}
        <Txt variant="display" numberOfLines={2}>{title}</Txt>
      </View>
      {right}
    </View>
  );
};

export const todayLine = (now = new Date()): string => now.toLocaleDateString('en', { weekday: 'long', day: 'numeric', month: 'long' });
