# appgenome functions and hooks

Generated from the code (`npm run skill`).

## createBrand (function)

A brand's whole design from a colour (and, ideally, a measured style vector): tokens, component variants, motion, and the variants again for each platform (iOS, Android, web), so the brand looks native on each. Deterministic: the same options always give the same design. Pass the result to AppgenomeProvider, which draws the one for the platform it runs on.

Source: `src/library/brand.ts`

## appBrandPrompt (function)

The prompt that turns a logo and a photo into an app brand JSON for one domain: the design prompt plus the kind of business and its features, both read from the domain's catalog.

Source: `src/library/brand-json.ts`

## appBrandSchema (function)

The brand JSON schema for one domain: its profiles and features are the only ones accepted.

Source: `src/library/brand-json.ts`

## appFromJson (function)

The whole app design from a brand JSON, for one domain: navigation, screens, tokens, component genes, motion. Deterministic. Pass `others` (apps already issued in the same fleet) and the engine keeps this one apart from them.

Source: `src/library/brand-json.ts`

## parseAppBrandJson (function)

Reads JSON text (as pasted from a model, code fences allowed) and checks it against the domain's schema.

Source: `src/library/brand-json.ts`

## skeletonAppFor (function)

Source: `src/library/brand-json.ts`

## skeletonDesign (function)

Source: `src/library/brand-json.ts`

## skeletonJsonFor (function)

A domain's skeleton app: the skeleton design with every feature of the domain on, so its structure and business logic show.

Source: `src/library/brand-json.ts`

## defineDomain (function)

Checks a domain once, where it is defined, so a broken catalog fails fast and not in the middle of a render.

Source: `src/engine/domain.ts`

## featuresOf (function)

Feature switches a domain's catalog knows (from intents, screens and profiles), sorted.

Source: `src/engine/domain.ts`

## profilesOf (function)

Kinds of business a domain's catalog has patterns for.

Source: `src/engine/domain.ts`

## catalogFromModel (function)

A catalog whose structure the engine designed from the model. The domain brings what it draws (screen layouts, navigation models, fonts, tones); a page with no layout of its own gets a plain one, so every generated page can be drawn and checked from day one.

Source: `src/engine/model.ts`

## sitemapOf (function)

The engine's sitemap for a model. Home is always there. A browsed object is a top-level section; one item opens under its collection (or under the item it belongs to); create and run tasks are flows under where they start; manage tasks are pages under the account. Priorities come from the tasks, the primary action is the most important daily flow, and every core task gets a journey with a tap budget (engine/plan.ts checks it on each app).

Source: `src/engine/model.ts`

## taskPriority (function)

daily + critical = 10, rare + occasional = 3: the same 0..10 scale as a hand-written page's priority.

Source: `src/engine/model.ts`

## checkMarketing (function)

Source: `src/engine/marketing.ts`

## marketingSpec (function)

The marketing page for an app: the same brand, its own story.

Source: `src/engine/marketing.ts`

## promoScale (function)

The scale from a frame's logical layout to its exported (or shown) width.

Source: `src/engine/promo.ts`

## vec (function)

Builds a vector from a partial one; missing dimensions stay neutral.

Source: `src/engine/vector.ts`

## designFromJson (function)

A design for any kind of app from a design brand: tokens, component genes, motion and type, derived the way appFromJson derives them, with no domain screens, navigation or features in it. Pass it to AppgenomeProvider. Deterministic: the same JSON always gives the same design.

Source: `src/library/brand-json.ts`

## parseDesignBrandJson (function)

parseBrandJson for a design brand: the same forgiving reading (code fences, path-based errors). An app brand JSON also passes: its `profile` and `features` are left out, since a design does not use them. Anything else unknown is refused, so a typo does not pass silently.

Source: `src/library/brand-json.ts`

## appNameFromFile (function)

A readable app name from a logo's file name: no extension, no "logo", "final", "v2" or size suffixes, separators as spaces, each word capitalised ("taskly-logo_v2.png" gives "Taskly"). Kept to 30 characters. A name that is already plain text passes through tidied.

Source: `src/library/logo-colours.ts`

## brandFromLogoColours (function)

A design brand from a logo's colours. The style numbers are a first guess from the primary: saturated colours read energetic and playful, muted ones calm and premium, orange-reds warm and blues cool; a second colour makes the brand a little less spare. `name` is kept to 30 characters.

Source: `src/library/logo-colours.ts`

## paletteFromImageUrl (function)

Web only: the palette of an image at a URL (an object URL from a dropped file, or a same-origin image). It is drawn small on an offscreen canvas and read back. Rejects with a plain message when it cannot be read (not on the web, a broken image, or another site's image the browser will not share).

Source: `src/library/logo-colours.ts`

## paletteFromPixels (function)

The main colours of an image, from its RGBA pixels (as `getImageData` gives them). Transparent, near-white and near-black pixels are left out (they are the ground or the ink, not the brand colour) unless the logo has nothing else; the rest are bucketed and ranked by how many pixels share a colour times how saturated it is. Throws a plain error when there is no colour at all.

Source: `src/library/logo-colours.ts`

## useStrings (hook)

The library's words, with the provider's overrides applied. Works outside a provider too (the defaults).

Source: `src/runtime/strings.ts`

## useAction (hook)

The Button props for one of a screen's actions, from the spec: the engine ranked it (generate.ts rankActions), so the screen never picks emphasis itself. Spread it on the button that runs the action:    <Button label="Place order" {...useAction('order', 'place-order')} onPress={place} />  A screen that declares actions but not this one shows it as low emphasis; a screen that declares none (an older spec) leaves the button's own choice.

Source: `src/runtime/app-context.tsx`

## useActions (hook)

All of a screen's actions at once: one hook call at the top of the screen, then a lookup per button, so a button shown only in one state stays legal:    const act = useActions('session'); ... {done ? <Button label="Finish" {...act('finish-workout')} onPress={finish} /> : null}

Source: `src/runtime/app-context.tsx`

## platformOf (function)

A platform from anything `Platform.OS` can be: macOS and Windows builds follow the web's desktop conventions.

Source: `src/engine/platform.ts`

## auditDom (function)

Audits what is rendered under `root` against the layout rules and returns what breaks them. Runs in a browser (or a DOM): it reads real layout, so in a DOM without layout (happy-dom, jsdom) only the rules you stub rects for can fire.  Silence a rule for a part of the screen with `data-design-ignore="rule-a rule-b"` (or `*`) on an ancestor, with `data-design-reason="…"` for accessibility rules; `data-design-scope` marks a nested screen (a preview phone) that counts its own main button and its own type budget (sizes, weights, faces). Nodes under `data-design-check` (the overlay itself) are never audited.

Source: `src/runtime/design-audit.ts`

## defineRules (function)

Typed identity, so `appgenome.rules.ts` gets ids, params and the protected checks from the editor.

Source: `src/rules/config.ts`

## resolveRules (function)

Every rule after the brand and app layers. Plain JSON: the overlay, the native registry and the screen scripts all read it, and `auditDom` takes it as it is.

Source: `src/rules/config.ts`

## scopeMayLoosen (function)

May a scope (RuleScope, data-design-ignore) loosen this rule? Not when the app locked it, and a protected rule only with a reason.

Source: `src/rules/config.ts`

## useRules (hook)

Source: `src/runtime/rules-context.ts`

## useTheme (hook)

Source: `src/runtime/theme.tsx`

## upgradeSpec (function)

Brings a stored spec up to the current version. A current spec (or anything that is not a spec) comes back unchanged; validate it afterwards as usual. Version 1 -> 2 renames the colour roles and adds the new ones.

Source: `src/engine/migrate.ts`

## buttonTreatment (function)

The colours of one button, from the brand's colour roles. Every text colour is one the palette already holds to its contrast target on that background (engine/color.ts CONTRAST_RULES), so no treatment can fail contrast.

Source: `src/archetypes/ui/emphasis.ts`

## mediumStyleFor (function)

How a medium action is drawn: a soft fill on iOS (tinted) and Android (tonal), an outline on the web.

Source: `src/archetypes/ui/emphasis.ts`

## resolveEmphasis (function)

Explicit emphasis and tone win; otherwise the kind decides; nothing at all is a high brand action.

Source: `src/archetypes/ui/emphasis.ts`

## barTone (function)

How a button in a top bar may be drawn (rule platform-top-bar-action). No bar draws a filled accent circle: the main action is a plain glyph in the accent (HIG bar button, M3 standard icon button). iOS and Android bars hold plain glyphs only; the web may keep a quiet filled circle.

Source: `src/archetypes/ui/kit.tsx`

## haptic (function)

A light tap of confirmation (set logged, class booked). Strength from the brand's motion; none for still brands and on web.

Source: `src/archetypes/ui/blocks.tsx`

## scrollbarCss (function)

The CSS for one scope (null: the whole page).

Source: `src/archetypes/ui/scrollbar.tsx`

## scrollbarLook (function)

What the brand's scrollbar looks like, from its genes and tokens.

Source: `src/archetypes/ui/scrollbar.tsx`

## useSnackbar (hook)

Snackbar state for a screen: show(message, undo?, tone?) and the props to spread. A second message replaces the one showing, or waits its turn when the brand's `many` gene queues them.

Source: `src/archetypes/ui/controls.tsx`

## todayLine (function)

Source: `src/archetypes/ui/kit.tsx`

## useLabelOf (hook)

An intent's label from the app's domain catalog (AppgenomeProvider `catalog`); the id itself when it has none.

Source: `src/archetypes/nav/shared.tsx`

## actionPlacement (function)

Where this theme puts a main action (a wide web window puts it in its side menu).

Source: `src/archetypes/nav/app-nav.tsx`

## useMainAction (hook)

The main action as this platform places it: put `inBar` in the screen's top bar and `floating` in Page's fab slot.

Source: `src/archetypes/nav/app-nav.tsx`

## formatPrice (function)

A price as text, the way Price draws it: whole amounts without ".00" unless `exact`.

Source: `src/archetypes/ui/extended.tsx`

## seriesColors (function)

Categorical colours for a breakdown, a legend or a chart's series, derived from the brand: the first is the brand itself, the rest walk round the hue circle at the brand's tone. Each reads at 3:1 on `bg`. Apps never type a hex for a category.

Source: `src/engine/color.ts`

## definePalettes (function)

The brand's palettes. `primary` is the brand colour, `accent` the logo's second colour (absent = the brand's own), `warmth` how much the greys lean toward the brand.

Source: `src/engine/palettes.ts`

## traceRoles (function)

Where each role sits: its palette and the nearest tone. A role is on its palette when it is a grey of the neutrals, or carries its palette's hue.

Source: `src/engine/palettes.ts`

## useFieldControl (hook)

Which control a field gets with the current brand, and why (for docs and studios).

Source: `src/archetypes/ui/field.tsx`

## controlFor (function)

The control for one field: the genome's preference when the question allows it, otherwise the first control that the question allows. Every question allows at least one control, so this always answers.

Source: `src/engine/behaviour.ts`

## iconStrokeOf (function)

The stroke an icon draws with: the system stroke scaled by the weight gene, kept inside the rule's range.

Source: `src/engine/behaviour.ts`

## motionFrames (function)

The frames of one style. Arrivals (enter, expand, overlay, select) run from hidden at 0 to rest at 1; press runs from rest at 0 to pressed at 1. Only transform and opacity, so every style runs on the UI thread.

Source: `src/engine/behaviour.ts`

## ambientise (function)

The brand dressed for the ambient: palette, scheme and motion; structure, type and components untouched.

Source: `src/engine/ambient.ts`

## daylightAt (function)

The daylight at an hour of the day (0..24), given sunrise and sunset hours.

Source: `src/engine/ambient.ts`

## weatherFromCode (function)

WMO weather code (as Open-Meteo reports it) to a kind of weather.

Source: `src/engine/ambient.ts`

## mergeTuning (function)

Library defaults first, then the app's own changes (they win), then trends (the app's over the library's).

Source: `src/engine/tuning.ts`

## parseTuning (function)

Reads a tuning file; throws with the first problem.

Source: `src/engine/tuning.ts`

## applyTuneChanges (function)

Applies changes in order to a tuning, for one brand. Each is schema-checked and must keep every rule on every platform its scope covers; one that does not is rejected with the reason, and the rest still apply. An AI's change is stored `reviewed: false`.

Source: `src/library/tune.ts`

## buildTrends (function)

Shares per gene from the references: all platforms together, and each platform on its own.

Source: `src/library/tune.ts`

## describeForAi (function)

The whole brand as plain JSON for a model: per component its genes (with what each option breaks), tunable tokens and trend gaps.

Source: `src/library/tune.ts`

## inspectComponent (function)

Everything the inspector shows for one component of one brand on one platform.

Source: `src/library/tune.ts`

## shuffleComponent (function)

Shuffle one component: another combination of its genes that keeps every rule (neighbours may be redrawn), as setGene changes. Null when the component has no other valid look on this brand.

Source: `src/library/tune.ts`

## createBrand options

```ts
export type BrandOptions = {
  /** Shown by the brandmark and used to name the theme. */
  name?: string;
  /** Your brand colour. Every other colour is derived from it and checked for contrast. */
  primary: `#${string}`;
  /** Leave out to let the brand decide. */
  scheme?: 'light' | 'dark';
  /** Same seed, same design. Defaults to the name + colour, so a brand always gets the same result. */
  seed?: string | number;
  /**
   * The brand's style, 0..1 per dimension (energy, calm, warmth, minimalism,
   * density, community, premium, playful). Measure it from a logo and photo
   * with the `genome` tool, or set the ones you know; the rest come from the seed.
   */
  vector?: Partial<StyleVector>;
  /** Optional overrides. Anything left out is chosen from the brand. */
  font?: string;
  density?: DesignIntent['density'];
  shape?: DesignIntent['shape'];
  elevation?: DesignIntent['elevation'];
  typeRatio?: DesignIntent['typeRatio'];
  motion?: DesignIntent['motion'];
  /** Spacing scale, 0.9 to 1.12. */
  proportion?: number;
  /** A second brand colour: the tonal family (chips, selection, tonal buttons) takes its hue. */
  accent?: `#${string}`;
  /** @deprecated The old name of `accent`, still read. */
  secondary?: `#${string}`;
  /** BCP 47 language tag: right-to-left languages mirror every row; prices and dates are written for it. */
  locale?: string;
  /** WCAG level (AA or AAA) and the smallest text size (12 to 16) the brand commits to. */
  accessibility?: { contrast?: 'AA' | 'AAA'; minText?: number };
  /** A copy tone id (the brand's voice). */
  voice?: string;
  /** The platforms the app ships on; genomes are made for these. Absent = iOS, Android and web. */
  platforms?: readonly DesignPlatform[];
  /**
   * Pin any variant the engine would otherwise pick, by component and part:
   * `{ 'step-indicator': { marker: 'sub' }, glyph: { chat: 'pair' } }`. What you
   * pin is kept as given; every part you leave out is still chosen by the
   * engine around it, so the rest of the design agrees with your choice.
   */
  components?: Genome;
  /**
   * The domain catalog to build structure from (`domain.catalog`, see defineDomain).
   * Leave out for a design only (the design catalog): tokens, genes, motion and type.
   */
  catalog?: Catalog;
};
```
