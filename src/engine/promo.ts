/**
 * Promo formats: the images an app needs outside itself (store screenshots,
 * social posts and stories), as data. Each has the exact pixel size the
 * platform asks for and the safe zone its own buttons and captions leave
 * clear. The promo components (archetypes/promo.tsx) lay out inside the safe
 * zone and the design check (`promo-safe-zone`, `promo-text-size`) holds them
 * to it; `skills/appgenome/scripts/export-promo.ts` saves each as a PNG.
 *
 * Numbers change when the platforms redesign; each format names its source.
 */

export type Insets = { top: number; right: number; bottom: number; left: number };

export type PromoFormatSpec = {
  label: string;
  /** Exported size in pixels. */
  width: number;
  height: number;
  /** What the platform's own UI covers, in pixels of the exported image. */
  safe: Insets;
  /** At most this many words of headline: read at a glance while scrolling. */
  words: number;
  source: string;
};

const NONE: Insets = { top: 0, right: 0, bottom: 0, left: 0 };

export const PROMO_FORMATS = {
  /** App Store, iPhone 6.9" display: the size every iPhone listing needs. */
  'app-store': {
    label: 'App Store screenshot (iPhone 6.9")',
    width: 1320,
    height: 2868,
    safe: NONE,
    words: 6,
    source: 'https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications',
  },
  /** Google Play phone screenshot, 9:16 at 1080 px: the size that qualifies for promotion. */
  'play-store': {
    label: 'Google Play screenshot (phone)',
    width: 1080,
    height: 1920,
    safe: NONE,
    words: 6,
    source: 'https://support.google.com/googleplay/android-developer/answer/1078870',
  },
  /** Google Play feature graphic, shown above the listing and in promotions. */
  'play-feature': {
    label: 'Google Play feature graphic',
    width: 1024,
    height: 500,
    safe: NONE,
    words: 6,
    source: 'https://support.google.com/googleplay/android-developer/answer/1078870',
  },
  /** Instagram feed post, 4:5; the profile grid crops it to a centred 3:4 (about 34 px a side). */
  'instagram-post': {
    label: 'Instagram post (4:5)',
    width: 1080,
    height: 1350,
    safe: { top: 0, right: 34, bottom: 0, left: 34 },
    words: 8,
    source: 'https://www.oktopost.com/blog/instagram-grid-size-guide/',
  },
  /** Instagram story: the account bar covers the top and the reply bar the bottom. */
  'instagram-story': {
    label: 'Instagram story (9:16)',
    width: 1080,
    height: 1920,
    safe: { top: 250, right: 48, bottom: 250, left: 48 },
    words: 8,
    source: 'https://postsyncer.com/tips/instagram-image-sizes-complete-guide',
  },
  /** TikTok: tabs on top, the like/comment/share column on the right, caption and sound below. */
  tiktok: {
    label: 'TikTok (9:16)',
    width: 1080,
    height: 1920,
    safe: { top: 220, right: 140, bottom: 480, left: 60 },
    words: 8,
    source: 'https://www.revid.ai/tiktok-safe-zone',
  },
} as const satisfies Record<string, PromoFormatSpec>;

export type PromoFormat = keyof typeof PROMO_FORMATS;
export const PROMO_FORMAT_IDS = Object.keys(PROMO_FORMATS) as PromoFormat[];

/**
 * Promo frames are laid out at this many logical pixels across and scaled to
 * the exported size, so the theme's type, spacing and radii keep their
 * proportions at any size (a 1080 px story reads like a 360 pt phone screen).
 */
export const PROMO_BASE_WIDTH = 360;

/**
 * Smallest text in an exported promo, as a share of the image width. A 1080 px
 * story is shown about 390 pt wide, so 3% is about 12 pt on the phone: the
 * smallest readable caption (Apple HIG).
 */
export const PROMO_MIN_TEXT = 0.03;

/** The scale from a frame's logical layout to its exported (or shown) width. */
export const promoScale = (format: PromoFormat, width: number = PROMO_FORMATS[format].width): number => width / PROMO_BASE_WIDTH;

/** The frame's logical height for its logical width. */
export const promoLogicalHeight = (format: PromoFormat): number => (PROMO_BASE_WIDTH * PROMO_FORMATS[format].height) / PROMO_FORMATS[format].width;

/** The safe zone in logical pixels. */
export const promoSafe = (format: PromoFormat): Insets => {
  const f = PROMO_FORMATS[format];
  const k = PROMO_BASE_WIDTH / f.width;
  return { top: f.safe.top * k, right: f.safe.right * k, bottom: f.safe.bottom * k, left: f.safe.left * k };
};

/**
 * A phone drawn around a screen in a promo: its screen is a 390 × 844 pt
 * phone (the commonest iPhone width), and the bezel and corner are shares of
 * the screen width, like the real thing.
 */
export const PROMO_DEVICE = { screenWidth: 390, screenHeight: 844, bezel: 0.035, corner: 0.13, island: 0.3, share: 0.72 } as const;

/** The status bar the app sits under, in points: iOS with a Dynamic Island 54, Android 32 dp, none on the web. */
export const PROMO_STATUS_BAR = { ios: 54, android: 32, web: 0 } as const;

/** Words in a headline, counted the way a reader skims them. */
export const wordCount = (text: string): number => text.trim().split(/\s+/).filter(Boolean).length;
