import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { GENE_GROUPS } from '../src/engine/components';
import { openReason, PLATFORM_CONVENTIONS, PLATFORM_LABEL, PLATFORM_ONLY_OPTIONS, PLATFORMS, platformOptions, platformRuleFor, type DesignPlatform } from '../src/engine/platform';
import { createBrand } from '../src/library/brand';
import type { Hex } from '../src/engine/color';

/**
 * Writes the platform matrix in docs/research/platform-rules.md: every
 * component part (gene), its options, what iOS, Android and the web do with
 * it, the rule behind it, and which options 120 sample brands actually end up
 * with on each platform (so a part the platform pins to one option shows as
 * such). The audit notes at the top are kept in AUDIT below.
 *
 *   npm run platform-matrix
 */

const COLOURS: readonly Hex[] = ['#2f6fdb', '#ff4d1a', '#699476', '#22d2ed', '#8b5cf6', '#e11d48', '#0f766e', '#ca8a04', '#111111', '#f472b6'];
const BRANDS = COLOURS.flatMap((primary, i) => Array.from({ length: 12 }, (_, s) => createBrand({ name: `Sample ${i}-${s}`, primary, seed: i * 101 + s })));

const cell = (component: string, gene: string, options: readonly string[], p: DesignPlatform): string => {
  const all = platformOptions(component, gene, options, p);
  const native = all.filter((o) => o.status === 'native').map((o) => o.option);
  const never = all.filter((o) => o.status === 'never').map((o) => o.option);
  const strict = platformRuleFor(component, gene)?.only?.includes(p) ?? false;
  const seen = new Map<string, number>();
  for (const b of BRANDS) {
    const v = b.platforms![p]![component]![gene]!;
    seen.set(v, (seen.get(v) ?? 0) + 1);
  }
  const used = [...seen.entries()].sort((a, b) => b[1] - a[1]).map(([o, n]) => (seen.size === 1 ? o : `${o} ${n}`));
  const said = native.length === 0 ? 'brand' : `${strict ? '**only** ' : ''}${native.join(' / ')}`;
  const off = never.length > 0 && !strict ? ` (never ${never.join(', ')})` : '';
  const one = seen.size === 1 ? ' · **one option**' : '';
  return `${said}${off}<br>→ ${used.join(', ')}${one}`;
};

const AUDIT = `# appgenome: platform rules matrix (iOS, Android, web)

Audit 2026-12-12, branch \`fix/platform-rules\` on top of \`origin/main\` (0985ffc).
Code: \`src/engine/platform.ts\` (\`PLATFORM_RULES\`, \`PLATFORM_OPEN\`,
\`PLATFORM_ONLY_OPTIONS\`, \`PLATFORM_CONVENTIONS\`), and the platform-aware design
rules \`shape-family\` and \`tab-bar-filled-icon\` in \`src/engine/components.ts\`.
The matrix at the end is generated: \`npm run platform-matrix\`.

Sources: Apple HIG (https://developer.apple.com/design/human-interface-guidelines/),
Material 3 (https://m3.material.io/components/), WAI-ARIA Authoring Practices
(https://www.w3.org/WAI/ARIA/apg/), WCAG 2.2, NN/g. Each rule carries its own links.

## How a part is decided

- **only X** (strong rule): on that platform nothing else is allowed, stronger than brand fit.
- **X / Y** (soft rule): the platform's own options, tried first; the brand's pick is kept when it is one of them. Design rules (shape family, accent budget, one selection language and so on) can still push to another option.
- **brand**: the platform has no say; the brand's own pick stays.
- **never**: an option made for another platform (iOS segmented tabs, the iOS tint tab bar, the Android ripple).
- The second line is what 120 sample brands (10 colours × 12 seeds) actually get. **one option** means every brand gets the same thing there: either the platform is firm, or a soft rule with one option pins it in practice.

## What the audit changed

Wrong or missing against the guides:

| Part | Before | Now | Why |
| ---- | ------ | --- | --- |
| \`checkbox.shape\` | Android: 101 of 120 brands got **round** checkboxes (the shape family forced them) | only a box on Android and the web | The M3 checkbox is a rounded box; on Android and the web a round box reads as a radio (NN/g). |
| \`radio.style\` | Android: 101/120 got a ring with no dot | only a dot on Android and the web | The M3 radio button and the HTML radio have a dot. |
| \`chip.shape\` | no rule; Android chips followed the pill buttons | rounded on Android | M3 chips have 8 dp corners even beside full-pill buttons. |
| \`shape-family\` (design rule) | counted M3's pill buttons beside rounded chips as a clash | a shape the platform itself sets is left out of the family check | M3 mixes these shapes on purpose. |
| \`tab-bar.icon\` | Android always outline | filled active icon on Android too | M3 navigation bar: the active destination shows a filled icon inside the pill. \`tab-bar-filled-icon\` now allows that on Android. |
| \`motion.overlay\` | iOS "rise", which other rules never let happen (0/120) | iOS scale or fade; Android fade or rise; web fade or scale | Sheets always rise in the runtime; this gene moves alerts, menus and messages. iOS alerts grow in (HIG alerts). |
| \`menu.destructive\` | no rule | only red on iOS | iOS draws a destructive menu item in red (HIG menus). |
| \`menu.surface\` | popover everywhere | Android: popover or bottom sheet | M3 allows a bottom sheet in place of a menu on phones. |
| \`calendar.selected\` | no rule | only fill on iOS and Android | Calendar and the M3 date picker fill the chosen day; a ring marks today. |
| \`action-sheet.layout\` | no rule | only a list on iOS | iOS action sheets are a list of buttons; a grid of icons is the share sheet. |
| \`search.shape\` | no rule | pill on Android | The M3 search bar is fully rounded. |
| \`tabs.track\` | no rule | line on Android | M3 tabs sit on a full-width divider. |
| \`slider.track\`, \`progress.track\` | no rule | thin on iOS | The system slider and progress view are thin. |
| \`accordion.icon\` | web chevron only; no source for the iOS choice | web chevron or plus; HIG disclosure controls cited | NN/g: both are understood on the web. |
| \`command.place\` | top everywhere, no reason given | only top on phones; top or centre on the web | The keyboard covers the middle of a phone screen. |

Too strict (a soft rule with one option pinned a part the platform leaves open):

| Part | Before | Now |
| ---- | ------ | --- |
| \`button.shape\` on the web | always rounded (120/120) | the brand decides (rounded 70, pill 50) |
| \`icon-tile.shape\`, \`avatar.shape\` on the web | always squircle / circle | the brand decides |
| \`motion.press\` on the web | dim or shrink | the brand decides (hover and the focus ring follow anyway); the ripple stays Android-only |
| \`refresh.tint\` on the web | accent | the brand decides: a mouse does not pull to refresh |
| \`number-ticker.change\` on Android and the web | always fade | the brand decides; iOS keeps its rolling numbers |
| \`card.header\`, \`date-tile.layout\` | pinned on every platform with no platform source | no rule: the brand decides (listed in \`PLATFORM_OPEN\`) |

Also: every gene is now either governed by a platform rule or listed in
\`PLATFORM_OPEN\` with the reason no platform has a say (a test enforces it), and
the docs site shows that reason under the part. Two runtime conventions joined
the list (both already implemented): Android's system back closes the open sheet
or dialog (React Native \`Modal.onRequestClose\`), and on the web Escape closes it
and focus stays inside it (\`portal.web.tsx\`).

Checked and kept as they were (right per the guides): the iOS tab bar keeps its
labels and marks the tab by tint and filled icon; the Android navigation bar uses
a pill; no floating button on iOS (the main action sits inline); a segmented
control instead of top tabs on iOS, M3 outlined segmented buttons and underlined
tabs on Android; switches are capsules on phones with a plain thumb on iOS; iOS
has no checkbox (yes/no fields are switches); iOS sheets have a grabber, web
sheets a close button and no grabber; iOS alerts are centred, M3 dialogs
start-aligned with one row of buttons; Android snackbars sit at the bottom, one
at a time, words only; iOS has no toast (a top banner stands in), web toasts may
sit in a corner; back is a chevron with the previous title on iOS, an arrow on
Android; the ripple is Android-only; web links are underlined; web field labels
sit above the field; web chips wrap; wide web windows get a side menu instead of
a bottom tab bar.

## Left for later

- \`side-nav.indicator\` on the web is always \`bar\` (120/120): that is the
  remix-variety bug being fixed on \`fix/remix-variety\`, not changed here.
- Some genes never vary even without a platform (brand fit pins them):
  \`photo-hero.align\` (bottom 120/120), \`sheet.handle\` (bar), \`week-strip.today\`
  (ring), \`tab-bar.labels\`, \`nav-rail.labels\`, \`chat.mine\`. Same remix-variety work.
- \`time-picker.present\` on Android: M3 opens a time picker in a modal, but the
  design rule \`typed-time-inline\` keeps a typed time inline. It needs a dial
  style before the two can agree.
- iOS 26 (Liquid Glass) floats the tab bar and marks the chosen tab with a glass
  capsule; the rules still describe the iOS 18 tab bar.
- A share glyph (iOS square-and-arrow, Android three nodes) is a classic platform
  difference with no gene yet.

## The matrix
`;

const rows: string[] = [];
for (const c of GENE_GROUPS) {
  for (const [gene, options] of Object.entries(c.genes)) {
    const r = platformRuleFor(c.id, gene);
    const why = r ? `${r.title} · ${r.source.split(';').map((u, i) => `[${i + 1}](${u.trim()})`).join(' ')}` : `_${openReason(c.id, gene) ?? 'no rule'}_`;
    const po = PLATFORM_ONLY_OPTIONS[c.id]?.[gene];
    const only = po ? ` Platform-only: ${Object.entries(po).map(([o, ps]) => `${o} (${ps.map((p) => PLATFORM_LABEL[p]).join(', ')})`).join(', ')}.` : '';
    rows.push(`| \`${c.id}\` | \`${gene}\` | ${options.join(', ')} | ${PLATFORMS.map((p) => cell(c.id, gene, options, p)).join(' | ')} | ${why.replace(/\|/g, '\\|')}${only} |`);
  }
}

const conventions = PLATFORM_CONVENTIONS.map((c) => `- ${PLATFORM_LABEL[c.platform]}: ${c.title}. (${c.source})`).join('\n');

const md = `${AUDIT}
| Component | Part | Options | iOS | Android | Web | Rule and source |
| --------- | ---- | ------- | --- | ------- | --- | --------------- |
${rows.join('\n')}

## While the app runs (not genes)

${conventions}
`;

writeFileSync(join(process.cwd(), 'docs/research/platform-rules.md'), md);
console.log(`docs/research/platform-rules.md: ${rows.length} parts`);
