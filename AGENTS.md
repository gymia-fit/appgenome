# appgenome: notes for AI agents

- Public API: `src/ui.ts`. Engine: `src/engine` (brand -> AppSpec). Apps written as folders: `src/app-dir` (read `src/app-dir/AGENTS.md` before touching an `app/` folder).
- Check your work with `npm run typecheck` and `npm test`; for an app folder, `npm run app -- <dir> <out> --check`.
- Design values come from the theme (`useTheme()`), never literals; `tests/no-literals.test.ts` and the app build check this.
- Generated files (`*.generated.ts`, `*.registry.tsx`, `*.manifest.json`, `src/docs/*.json`) are rebuilt by scripts; change their sources instead.
- AI-written variants stay `reviewed: false` until a person reviews them.
- AI agents building apps with the library: load the skill in `skills/appgenome` (SKILL.md + generated references; `npm run skill` rebuilds it).
