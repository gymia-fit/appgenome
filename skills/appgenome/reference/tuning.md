# Tuning

Changes made by eye on top of what the engine drew: in dev mode (Alt+T in a development build on the web: hover a component, click it, Shuffle or pick options and sizes, Save) or by an AI with `npm run tune`. Both go through the same checks.

## With npm run tune

- `npm run tune -- describe --brand <brand.json> --component card,chip` lists, per component, each gene's options (with the rules an option breaks), the sizes it reads and what one grid step would break.
- Write the changes below as a JSON array and run `npm run tune -- apply --brand <brand.json> --tuning tuning.json --changes changes.json --write`. A change that breaks a rule on any platform it covers is rejected with the reason; pick another.
- Pass the file to the provider: `<AppgenomeProvider brand={brand} tuning={parseTuning(tuningJson)}>`. In a browser, `window.__APPGENOME_TUNE__` (dev build) has the same `describe`, `apply` and `save`.

## Changes

- `{ "op": "setGene", "scope": "all" | "ios" | "android" | "web", "component": "<id>", "gene": "<gene>", "option": "<option>", "note"?: "<why>" }` pins one gene of one component. Component ids and their genes are in reference/components.md and in `npm run tune -- describe`.
- `{ "op": "tuneToken", "scope": ..., "path": "<token path>", "steps": <-6..6> }` moves one derived size: one step is 4 pt on the grid (four for widths of 160 pt and more). `steps` is the total, not a delta: write 2 to sit two steps up, 0 to go back.

Sizes that may move (everything else, type sizes, colours, motion, opacity, belongs to the rules):

- `ui.space.*`
- `ui.layout.phone`
- `ui.layout.readable`
- `ui.layout.maxContent`
- `ui.layout.column`
- `ui.layout.sidebar`
- `ui.column.*`
- `ui.icon.*`
- `ui.avatar.*`
- `ui.leading`
- `ui.hit`
- `ui.fab`
- `ui.topBar`
- `ui.track.*`
- `ui.dot`
- `ui.shelf.peek`
- `size.*`
- `radius.sm`
- `radius.md`
- `radius.lg`
- `radius.xl`
- `inset`

## Rules

- A change must keep every rule on every platform its scope covers; `all` means every platform the brand ships on. If an option only fits one platform, scope it to that platform.
- A gene may need a neighbour redrawn to fit (a link rule); the engine does that itself and never touches a pinned gene.
- The last change to a gene or size wins; platform scopes win over `all`; the app's tuning wins over the library defaults (`src/library/tuning.defaults.json`).
- A change by an AI is stored `reviewed: false` and drawn only in dev mode until a person approves it (in the dev mode panel, or `npm run tune -- review --tuning <file> --write`).

## Trends

A domain can carry trends: for each component gene, the share of reference apps using each option (`npm run tune -- trends <source.json> --out <trends.json>`). Pass them to AppgenomeProvider `trends`: the genome leans toward them while the brand's colours, font, intents and every rule hold, and pins still win. A reference written by an AI counts only once reviewed.
