# appgenome: notes for AI agents

- Public API: `src/ui.ts`. Engine: `src/engine` (brand -> AppSpec). Apps written as folders: `src/app-dir` (read `src/app-dir/AGENTS.md` before touching an `app/` folder).
- Check your work with `npm run typecheck` and `npm test`; for an app folder, `npm run app -- <dir> <out> --check`.
- Design values come from the theme (`useTheme()`), never literals; `tests/no-literals.test.ts` and the app build check this.
- Generated files (`*.generated.ts`, `*.registry.tsx`, `*.manifest.json`, `src/docs/*.json`) are rebuilt by scripts; change their sources instead.
- AI-written variants stay `reviewed: false` until a person reviews them.
- AI agents building apps with the library: load the skill in `skills/appgenome` (SKILL.md + generated references; `npm run skill` rebuilds it).
- Read and edit code with `scripts/codemap` (Rust, builds itself on first use; details in `tools/codemap/README.md`). It saves most of the tokens and steps of reading whole files. Work in at most 4 tool calls:
  1. One call: `scripts/codemap map <every file involved>` (signatures + line ranges); add `&& scripts/codemap find <Name> src` for anything not named.
  2. One call: `scripts/codemap show <file> <Symbol>` for every body you must see, chained with `&&`. Never read whole source files.
  3. One call: all edits, chained with `&&`: `scripts/codemap add <file> --after <Symbol> <<'EOF' … EOF` for new code, `scripts/codemap replace <file> <Symbol> <<'EOF' … EOF` for a changed declaration (both refuse broken syntax).
  4. `scripts/codemap check .` (typecheck errors only); fix and re-check if needed. Run `npm test` before merging.
