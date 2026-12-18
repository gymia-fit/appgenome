# codemap (Rust) — token-cheap code navigation and editing for AI agents

One small program, no Node needed. Reads **TypeScript (.ts/.tsx) and Rust (.rs)** with tree-sitter.

## Install
    npm run codemap:build      # or just use scripts/codemap: it builds on first use
    scripts/codemap map src/engine/color.ts

## Commands (run from the repo root)
- `scripts/codemap map <file|dir>...` — every declaration's signature with its line range (≈90% fewer tokens than reading files)
- `scripts/codemap show <file> <Symbol>` — one declaration's code (`Class.method`, `Type.method` for Rust impl blocks)
- `scripts/codemap find <Name> [dir]` — where a name is declared and every line that references it
- `scripts/codemap add <file> --after <Symbol> <<'EOF' … EOF` — insert code after a declaration, keeping indentation; refuses broken syntax
- `scripts/codemap replace <file> <Symbol> <<'EOF' … EOF` — replace one declaration; refuses broken syntax
- `scripts/codemap check [dir]` — `tsc --noEmit` (tsconfig.json) or `cargo check` (Cargo.toml), errors only, max 15 lines

## Agent protocol (also in the repo's AGENTS.md)
Work in at most 4 tool calls, minimal text:
1. One call: read the task + `scripts/codemap map` of every file involved (+ `scripts/codemap find <Name> src` for anything not named).
2. One call: `scripts/codemap show` every body you must see, chained with `&&`.
3. One call: ALL edits, chained with `&&` — `scripts/codemap add <file> --after <Symbol> <<'EOF' … EOF` / `scripts/codemap replace <file> <Symbol> <<'EOF' … EOF`.
4. `scripts/codemap check .`; if it reports errors, fix in one call and check again.
Never read whole source files. Run the full test suite before merging.
Tip for harnesses: run step 1 yourself and put the map in the agent's prompt; that saves a whole model turn.

## Speed (appgenome, 170 files)
map of all of `src` 213 ms · find 25 ms · show 11 ms · check = `tsc --noEmit` (~9 s, the slow step)

## Haiku tests with this binary (appgenome, 6 edits in 1.1–1.3k-line files, hidden checks + all 601 existing tests)
| Setup | Runs | Task tokens (total − 82k fixed) | Tool calls | Time | Result |
|---|---|---|---|---|---|
| Normal tools (no codemap) | 2 | ~66k avg | 11–13 | 53–55 s | 6/6 |
| codemap, step-by-step protocol | 2 | 14.5k / 16.3k | 6–7 | 55–60 s | 6/6, 601/601 |
| codemap, fast 4-call protocol | 2 | 15.5k / 16.1k | 4–5 | **35 s / 53 s** (one run needed a typecheck fix) | 6/6, 601/601 |
