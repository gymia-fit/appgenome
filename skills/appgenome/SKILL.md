---
name: appgenome
description: Build React Native / Expo screens and whole apps with the appgenome UI library, where the design (colours, type, spacing, shapes, component variants, motion) comes from one brand. Use whenever code imports from 'appgenome', or the user asks to build an app with their brand, their logo, or this library.
---

# Building with appgenome

appgenome is a React Native library (Expo and the web) whose whole design comes
from one brand. You write the screens and the logic; the brand decides how
every component looks. Your job is to use its components and tokens, never to
design around them.

## Set up

1. The library is not on npm. Copy its `src` into the app as `src/appgenome`
   and alias it: `"paths": { "appgenome": ["./src/appgenome/ui.ts"] }` in
   tsconfig.json (Expo reads it for Metro too). Install what it imports: the
   list is `src/appgenome/docs/deps.json`.
2. Make the brand once, at the root:
   ```tsx
   import { AppgenomeProvider, createBrand } from 'appgenome';
   const brand = createBrand({ name: 'Ledger', primary: '#0f8b8d' });
   export default function App() {
     return <AppgenomeProvider brand={brand}>{/* screens */}</AppgenomeProvider>;
   }
   ```
   With a brand JSON (from the logo, see reference/brand.md):
   `brandFromJson(BrandJsonSchema.parse(json))`. Its `font` field pins the
   font pairing; `secondary` the second colour.

## Rules that keep the design right

- **Everything from the library.** Screens are built from its components:
  `Page`, `Txt`, `Card`, `Row`, `Button`, `ListGroup` / `ListRow`,
  `Field`, `StatTile`, `LineChart`, `Sheet`, `AppNav`... (reference/components.md).
  Reach for a plain `View` only for layout around library parts.
- **No literal design values.** No hex colours, font sizes, paddings, radii,
  shadows or durations in styles. Read them from `useTheme()`
  (`theme.colors.*`, `theme.ui.space.*`, `theme.shape.*`, `theme.type.*`;
  reference/theme.md). The build and the design check flag literals.
- **Text is `Txt` with a variant** (display, title, headline, body, label,
  caption, micro, number, stat). Never set fontSize or fontFamily yourself.
- **One primary action per screen** (`Button` default kind). The rest are
  secondary or ghost.
- **Ask questions with `Field`**, not a hand-picked control: `ask="toggle"`,
  `"pick"`, `"multi"` or `"amount"`. The brand chooses switch or checkbox,
  segments or chips, slider or stepper.
- **Navigation is `AppNav`** with tabs and at most one main action; it becomes a
  tab bar, an M3 navigation bar or a side menu by platform.
- **Long lists use `List`** (virtualised). Large drawings go in `ZoomView`.
  Overlays are `Sheet`, `Dialog` or `ActionSheet`.
- **Icons by name** (reference/icons.md); money with `Price` / `formatPrice`
  (locale-aware); numbers that move with `NumberTicker`.
- **Accessibility:** every pressable has a label; touch areas come from
  `theme.ui.hit` (use `Tap` around custom pressables).

## Check your work

- `npx tsc --noEmit` must pass.
- Run the web build and the design check (`auditDom` from 'appgenome', or the
  `DesignCheck` overlay in development): fix every error (reference/rules.md).

## Reference (generated from the code)

- reference/components.md: every component, what it is for, a compiled example, its props.
- reference/functions.md: functions and hooks (createBrand, brandFromJson, formatPrice...).
- reference/theme.md: the theme's tokens.
- reference/icons.md: icon names.
- reference/rules.md: the design rules the check enforces.
- reference/brand.md: the brand JSON prompt.
