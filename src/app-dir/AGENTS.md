# App directory: guide for AI agents

You are editing an app built from folders. Change folders and files here; never edit
the generated `*.generated.ts`, `*.registry.tsx` or `*.manifest.json`. After any change,
run the build and fix every `error` it prints:

```bash
npm run app -- <app dir> <out file>            # compile, print routes, check every rule
npm run app -- <app dir> <out file> --check    # what CI runs
```

Before changing anything, read the manifest (`<out>.manifest.json`): every page, every
block and component with what it is for, its props, where it was placed and why, its
variants, every rule with its source, and the JSON Schema of each kind of file.

## Files

| File | Helper | Holds |
| --- | --- | --- |
| `app.ts` | `defineApp` | home page, primary action, navigation models, fonts, tones, app-wide rules |
| `<page>/page.ts` | `definePage` | label, priority 0..10, `reach` tap budget, feature flag, ranked `actions` |
| `<page>/rules.ts` | `defineRules` | pattern rules for this page |
| `<page>/blocks/<id>.ts` | `defineBlock` | a part shown only on this page (`01.` prefix = pinned) |
| `<page>/layouts/<id>.ts` | `defineLayout` | one way to draw the page |
| `components/<id>.ts` | `defineComponent` | a part placed on pages by the routing rules |
| `<name>.<variant>.ts` + `.tsx` | `defineVariant` | another way to draw a block or component |
| `<name>.tsx` | (default export) | the default drawing |
| `<name>.props.ts` | (type only) | optional shared `Props` type for the default and its variants |

Every file is plain data checked against a schema. Unknown fields are errors.

## Writing a component

- Fill `describe` (one or two sentences: what it shows, why a member wants it) and
  `props` (prop name to TypeScript type). Agents and people read both.
- Say where it belongs with `about` (its subject's page) and `links` (pages it opens);
  do not list it on pages. Use `on` only when the rules cannot express the placement.
- Set `priority` for how much it matters; 7 or more also puts it on home.

## Actions and emphasis

- Declare what a page or block lets people do as ranked `actions`:
  `actions: [{ id: 'place-order', rank: 'high' }, { id: 'cancel', rank: 'low', tone: 'neutral' }]`.
  `rank` is how much it matters (`high | medium | low`), `tone` what kind it is
  (`brand`, `neutral`, or `danger` for destructive actions).
- The engine keeps each screen to one high and two medium actions. The page's own
  actions come first, then each shown block's in order; extras are demoted, so a
  block's `high` can show as medium on a busy page.
- In the component, never choose emphasis: spread the spec's ranking on the button,
  `<Button label="Place order" {...useAction('order', 'place-order')} onPress={...} />`.
  An action the page does not declare is drawn as low emphasis.
- A page whose buttons change with its state (a session: log a set, skip the rest,
  finish) gives each action its `state`: `{ id: 'finish', rank: 'high', state: 'done' }`.
  Each state has its own budget; an action without a state counts in every state.
  With several buttons, call `const act = useActions('<page>')` once at the top and
  spread `{...act('finish')}` on each, so a button shown in one state only stays a
  legal hook call.

## What an action does while it runs

- Return the promise from `onPress`: `<Button label="Save" onPress={() => save(draft)} />`.
  The engine designs busy, done and failed for the brand and platform (no double runs,
  a spinner only when it is slow, a check, haptics, a shake on iOS). Do not add your own
  spinner or `busy` state; do show why it failed (catch in the handler).

## Writing a variant

1. `npm run app:variant -- <app dir> <target> <variant> --ai --model <name> --prompt "<request>"`
   writes the config and a stub whose header is the full brief, and prints the brief.
2. Draw the component in the `.tsx`: same props, appgenome UI from `src/ui`, every
   colour, size and spacing from `useTheme()` (the build warns on literals), navigate
   only to pages in `links`, motion on transform and opacity only, labelled controls.
3. Set `style` in the `.ts` to the brands it suits (each dimension 0..1) and replace the
   `describe` TODO.
4. Leave `reviewed: false`. An AI variant is used in no app until a person sets
   `reviewed: true`. Do not set it yourself.
