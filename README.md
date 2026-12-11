# appgenome

**Generate structurally different apps from one business-logic core.**

Most white-label platforms change colours and a logo. Every tenant still gets the
same app. appgenome changes the *structure* instead: navigation model, screen
layouts, block order, typography and copy tone are all chosen per brand, while
every app shares the same domain logic, backend port and runtime.

```
logo.png + photo.png ──(Rust: k-means in OKLab)──▶ brand DNA (palette + style vector)
brand DNA ──(engine: vector matching + diversity)──▶ AppSpec (plain JSON)
AppSpec ──(one React Native runtime + archetype renderers)──▶ the app
owner chat ──▶ typed operations ──▶ validated AppSpec (never code)
```

Two example gyms are included, generated only from their logo and photo:

| | Iron Forge | Bloom Studio |
|---|---|---|
| Navigation | bottom tabs + centre "start" button | no tab bar: home hub + full-screen menu |
| Home | dense dashboard: numbers, bars, programmes | photo-led sanctuary: one practice, an intention |
| Train | filterable list | curated collections |
| Session | strength HUD with load/rep steppers | guided one-pose-at-a-time flow with timed holds |
| Progress | charts and records | journal timeline |
| Community | leaderboard | circle with a composer |
| Shop | yes | feature off |
| Type / tone | technical mono / coach | editorial serif / calm |
| Scheme | dark | light |

Structural distance between the two: **0.77** (0 = same app, 1 = nothing shared).

## Run it

```bash
npm install
npm run web            # studio: both apps side by side, editable by chat
                       # http://localhost:8081/?app=iron-forge for one app full screen
```

Native: `EXPO_PUBLIC_APP=bloom-studio npx expo start` — one binary per gym ships one spec.

Regenerate the apps from their images (needs a Rust toolchain):

```bash
npm run samples        # render the example logos/photos (procedural, no stock images)
npm run forge          # images -> brand DNA -> AppSpec -> src/apps/*.spec.json
npm run fleet          # simulate 3,000 gyms and measure clone risk
npm test               # engine + domain tests (TypeScript)
npm run native:test    # Rust tests
```

## The ideas

### 1. Components are numbers (style vectors)

Brands, navigation archetypes, screen archetypes, blocks, font pairings and tones all
carry a vector over the same eight dimensions:
`energy, calm, warmth, minimalism, density, community, premium, playfulness` (0..1).

Generation is nearest-neighbour matching: `affinity = Σ (brand − ½)(archetype − ½)`.
"Make it bolder" is a nudge on the brand vector followed by a re-match.

Colour is **not** in the vector. It is derived from one brand colour in OKLCH and every
text/background pair is clamped to WCAG AA, so no edit can make text unreadable.

### 2. Diversity against similar brands

Two gyms with similar photos would get the same app. The generator adds a penalty for
choices already used by apps whose brand vector is close (`similarity⁴`, so only
near-twins really push). At fleet scale the Rust `genome fleet` command finds each
brand's k nearest brands; only those are passed as `others`.

```
fleet of 3000 gyms, k=8: Rust nearest-neighbour search 64 ms
no diversity     mean distance to nearest brand 0.112   structural clones 1029/3000
with diversity   mean distance to nearest brand 0.405   structural clones 43/3000
```

### 3. One core, many skins of *structure*

`src/domain/fitness` is UI-free: types, a backend port (`FitnessBackend`) with an
in-memory adapter, a pure session engine, pure insights, and one model hook per screen
intent (`useHomeModel`, `useSessionModel`, …). Archetypes only render models and emit
**intents** (`nav.go('session')`); the navigation archetype decides whether that is a
tab, a pushed page or a full-screen flow. Deep links and notifications would carry
intent ids, never routes, so moving a screen never breaks a link.

### 4. The owner edits through operations, never code

The chat turns an instruction into typed ops (`setNavArchetype`, `setScreenArchetype`,
`moveBlock`, `setPrimaryColor`, `nudgeStyle`, …). `applyOps` schema-checks each op,
applies it to a draft and runs the publish validator; an op that adds an error is
rejected and rolled back. Validation covers contrast, required screens (profile with
account deletion, legal) being reachable, nav capacity, feature gates and unknown
archetypes. Edited parts are **locked**, so a later "make it calmer" re-matches
everything except what the owner chose by hand.

The bundled parser is rule-based so everything runs offline. In production, ask an LLM
for `Op[]` JSON (see `ChatAdapter` in `src/engine/chat.ts`); the same validation applies.

### 5. Rust where it is heavy

`native/genome` (no dependencies beyond `png` and `serde`):

- `genome dna logo.png photo.png`: samples pixels, runs deterministic k-means++ in OKLab,
  picks the brand colour, measures lightness, colourfulness, warmth, contrast, detail and
  hue spread, and maps them to the style vector (formulas documented in `dna.rs`).
- `genome fleet brands.json --k 8`: multithreaded nearest-brand search for the diversity term.
- `genome samples dir`: renders the example logos and photos procedurally.

## Layout

```
native/genome/          Rust: image -> DNA, fleet neighbours, sample images
src/engine/             domain-agnostic: vectors, colour, spec schema, generator,
                        operations, validator, chat parser
src/domain/fitness/     business logic: types, backend port, core store, session
                        engine, insights, model hooks, catalog (archetype vectors)
src/archetypes/         renderers: 3 navigation models, 13 screen archetypes, primitives
src/runtime/            AppRuntime, theme from tokens, intent router, tone copy
src/studio/             owner studio (side-by-side apps + chat)
src/apps/               generated AppSpecs (committed so the app runs without Rust)
examples/brands/        brand inputs: brand.json + logo.png + photo.png
scripts/                forge (generate) and fleet (simulate) CLIs
```

## Adding to the space

- **A new archetype**: add its vector to `src/domain/fitness/catalog.ts` and a renderer to
  `src/archetypes/registry.tsx`. Every future app can now get it.
- **A new domain** (restaurant, clinic, school): write a catalog and model hooks for it;
  `src/engine` does not change.
- **A new gym**: add `examples/brands/<id>/{brand.json,logo.png,photo.png}` and run `npm run forge`.

## Status and limits

This is a working experiment, not a product:

- The image → vector formulas are heuristics. A vision model could refine the vector; the
  matching does not care where it comes from.
- The example data is seeded and shared by both apps; a real deployment implements
  `FitnessBackend` against its API per tenant.
- Store distribution of many per-tenant binaries has policy implications (Apple
  guideline 4.2.6 expects template-generated apps to be published by the content owner's
  own developer account). appgenome only addresses how the apps are made.

## License

MIT
