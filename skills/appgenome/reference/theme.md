# The theme (useTheme())

Every size, colour, radius, spacing, shadow and duration in a screen comes from here. Never type a number or a hex colour into a style.

```ts
export type Theme = {
  scheme: AppSpec['brand']['scheme'];
  colors: ColorTokens;
  radius: number;
  borderWidth: number;
  gap: (n: number) => number;
  motion: AppSpec['tokens']['motion'];
  /** Every derived size and colour, rules applied (see engine/design-rules.ts). */
  system: DesignSystem;
  /** Component tokens: spacing roles, sizes, media colours, elevation (engine/design-rules.ts). */
  ui: UiTokens;
  /** The app's component genome: which variant of each component it uses (engine/components.ts), for its platform. */
  genes: Genome;
  /**
   * The platform the design is drawn for (engine/platform.ts): the spec's, else
   * the one it runs on. Components read it for what the genome cannot hold:
   * hover and focus rings on the web, the ripple on Android, a side menu on wide windows.
   */
  platform: DesignPlatform;
  /** The brand's language (BCP 47): prices, numbers and dates are written for it. */
  locale: string;
  /** Reading direction from the locale: the roots lay rows out right to left when 'rtl'. */
  direction: 'ltr' | 'rtl';
  /** Resolved from the genome, so components never decide a shape or fill themselves. */
  shape: {
    button: number;
    chip: number;
    tile: number;
    surface: number;
    /** Selection controls and small elements, from their genes. */
    checkbox: number;
    badge: number;
    field: number;
    search: number;
    switchTrack: number;
    /** Floating action button corner, from its gene. */
    fab: number;
    /** Avatar corner for a given avatar size. */
    avatar: (size: number) => number;
  };
  /** Surface style for the genome's fill (outlined / tonal / raised / flat) at an elevation level. */
  surface: (level?: 0 | 1 | 2 | 3) => ViewStyle;
  /** Shadow style for an elevation level, or the accent glow for the one primary action. */
  lift: (level: 0 | 1 | 2 | 3 | 'glow') => ViewStyle;
  /** Three chart colours: the accent and two tints of it, contrast-checked on surface. */
  series: [string, string, string];
  type: {
    display: TextStyle;
    title: TextStyle;
    body: TextStyle;
    label: TextStyle;
    number: TextStyle;
    /** Emphasised body line: list titles, card titles inside rows (iOS "headline"). */
    headline: TextStyle;
    /** Secondary line under a title, metadata, timestamps. Muted by default. */
    caption: TextStyle;
    /** Tab labels and badges. */
    micro: TextStyle;
    /** A mid-size number inside a card. */
    stat: TextStyle;
  };
};

export type UiTokens = {
  /** Spacing roles, smallest to largest (rule spacing-hierarchy keeps the order). */
  space: { hairline: number; tight: number; inline: number; stack: number; inset: number; gutter: number; section: number; pageEnd: number };
  icon: { xs: number; sm: number; md: number; lg: number; xl: number; hero: number };
  /** One size for every leading visual in a row: icon tile, avatar, date tile. */
  leading: number;
  /**
   * The smallest touch area of any control, as real layout around what it shows.
   * Not hitSlop: react-native-web ignores it, and a slop can overlap the neighbour.
   */
  hit: number;
  avatar: { sm: number; md: number; lg: number };
  fab: number;
  /** How far the centre action rises above the tab bar (negative margin). */
  fabLift: number;
  tabIndicator: { width: number; height: number };
  topBar: number;
  brandmark: number;
  /** Progress tracks and rules: thin bar, thick bar, timeline line. */
  track: { thin: number; thick: number; line: number };
  /** Ring and gauge diameters, and their stroke. */
  ring: { sm: number; md: number; lg: number; xl: number; stroke: number };
  /** Check-in code square. */
  qr: number;
  /** Fixed label columns in timelines and tables (time, metric name). */
  column: { narrow: number; wide: number };
  /**
   * App-level widths, for laying out a whole app rather than a component:
   * `phone` (the app column on a wide window, a large phone's width), `readable`
   * (the longest comfortable line of body text), `maxContent` (the widest a page
   * gets on a big screen), and `sheet` (the share of the frame a sheet may fill).
   */
  /**
   * `column`: the narrowest a table column may be and still read (DataTable stacks or scrolls below it).
   * `sidebar`: a side column beside a page (PageIndex's index and "On this page").
   */
  layout: { phone: number; readable: number; maxContent: number; sheet: number; column: number; sidebar: number; direction: 'ltr' | 'rtl' };
  /** Letter spacing for a code shown to staff (pass ids). */
  codeTracking: number;
  dot: number;
  sheetHandle: { width: number; height: number };
  /** The one big round start button (home.focus) and its two halo rings. */
  orb: { core: number; ring: number; halo: number };
  /** The accent at low strength, for the ring between the orb and its halo. */
  accentRing: Hex;
  /** Media blocks as width / height. */
  heroAspect: { wide: number; tall: number };
  chart: { sm: number; md: number };
  /** Elevation levels 0–3; level n is lifted 2n px with a brand-tinted shadow. Border brands get none. */
  elevation: readonly [Shadow, Shadow, Shadow, Shadow];
  /** Coloured lift reserved for the single primary action. */
  glow: Shadow;
  media: { onMedia: Hex; onMediaMuted: Hex; chip: Hex; scrim: Hex; scrimStrength: number; codeBg: Hex; codeFg: Hex };
  /** Dimming behind sheets and menus. */
  overlay: Hex;
  overlayAlpha: number;
  pressedScale: number;
  pressedOpacity: number;
  skeleton: { min: number; max: number; pulse: number };
  /** The weights a screen uses; the theme may fold them together (at most four, rule font-weights). */
  weight: Record<'regular' | 'medium' | 'strong' | 'bold' | 'heavy', FontWeight>;
  spring: { speed: number; bounciness: number };
  z: { base: number; bar: number; overlay: number; sheet: number };
  type: { micro: TypeRole; stat: TypeRole; timer: TypeRole; timerSub: TypeRole; initials: TypeRole };
  /** Horizontal shelves: how much of the next card shows, and card shapes (width / height). */
  shelf: { peek: number; wideAspect: number; tallAspect: number };
  /** One day in a month calendar (square, gap between). */
  calendar: { gap: number };
  /** Largest Dynamic Type multiplier per text role: body text scales fully, big display text less (it already is big). */
  textScale: { body: number; display: number };
  /** Screen transitions: duration comes from motion; how far a pushed screen slides in. */
  transition: { push: number; fade: number; distance: number };
  /** Haptic strength for confirmations (set logged, booking); none for still brands. */
  haptic: 'none' | 'light' | 'medium';
  /** Every animation, by role, derived from the sizes that move (engine/motion.ts). */
  motion: MotionSystem;
  /** How an action looks and feels while it runs, when it is done and when it fails (engine/feedback.ts). */
  feedback: ActionFeedback;
  /** How touch is read on this platform: drag slop, swipe commit, long press, how a dismissed item leaves. */
  gesture: Gestures;
};
```
