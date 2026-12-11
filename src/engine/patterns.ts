/**
 * Structural patterns: rules about WHAT goes WHERE, learned from successful
 * apps and usability research (sources on each rule in the catalog).
 *
 * The style vector still decides which blocks and destinations a brand
 * prefers; these rules then arrange the chosen parts so the result keeps
 * the conventions people already know (home first, account last, the
 * primary action above the fold, one primary per screen...).
 *
 * Rules are data declared by the catalog, so another domain (the coffee
 * example) brings its own. `arrange*` applies them while generating;
 * `checkPatterns` re-checks a spec after owner edits. Hard rules are
 * errors (the edit is refused); soft ones are warnings the owner may
 * knowingly override.
 */

export type PatternLevel = 'error' | 'warn';

type Base = { id: string; title: string; source: string; level?: PatternLevel };

export type PatternRule = Base &
  (
    /** Navigation: these intents sit at the end, in this order (e.g. profile last). */
    | { kind: 'nav-last'; intents: readonly string[] }
    /** Navigation: never more than `max` destinations visible at once (others go behind More). */
    | { kind: 'nav-max'; max: number }
    /** Screen: `first` appears above `then` when both are present. */
    | { kind: 'before'; screen?: string; first: string; then: string }
    /** Screen: these blocks never sit directly next to each other. */
    | { kind: 'apart'; screen?: string; blocks: readonly string[] }
    /** Screen: at most `max` of these blocks on one screen (e.g. one primary action). */
    | { kind: 'at-most'; screen?: string; blocks: readonly string[]; max: number }
    /** Screen: if any of `blocks` is present, one is within the first `within` free positions (after the archetype's pinned opening). */
    | { kind: 'early'; screen?: string; blocks: readonly string[]; within: number }
    /** Screen: `block` only makes sense together with `needs` (one of). */
    | { kind: 'needs'; screen?: string; block: string; needs: readonly string[] }
  );

export type PatternViolation = { rule: string; level: PatternLevel; path: string; message: string };

const appliesTo = (rule: { screen?: string }, screen: string) => rule.screen === undefined || rule.screen === screen;

/* ------------------------------------------------------------------ */
/* Arrange (generation)                                                */
/* ------------------------------------------------------------------ */

/** Moves the `nav-last` intents to the end of the destination list, keeping everything else in score order. */
export const arrangeDestinations = (destinations: readonly string[], rules: readonly PatternRule[]): string[] => {
  const last = rules.flatMap((r) => (r.kind === 'nav-last' ? r.intents : []));
  const tail = last.filter((id) => destinations.includes(id));
  return [...destinations.filter((id) => !tail.includes(id)), ...tail];
};

/**
 * Arranges blocks chosen in preference order so the screen's rules hold.
 * `fixed` blocks (pinned by the archetype) keep their leading positions.
 * Greedy: each position takes the most-preferred remaining block that keeps
 * every rule satisfiable; drops blocks only for `at-most` and `needs`.
 */
export const arrangeBlocks = (
  screen: string,
  preferred: readonly string[],
  rules: readonly PatternRule[],
  fixed: readonly string[] = [],
): string[] => {
  const mine = rules.filter((r) => appliesTo(r as { screen?: string }, screen));

  // 1. Drop what may not be there at all: over the at-most cap, or missing its partner.
  let pool = [...preferred];
  for (const r of mine) {
    if (r.kind !== 'at-most') continue;
    let seen = 0;
    pool = pool.filter((id) => !r.blocks.includes(id) || fixed.includes(id) || ++seen <= r.max - fixed.filter((f) => r.blocks.includes(f)).length);
  }
  for (const r of mine) {
    if (r.kind === 'needs' && pool.includes(r.block) && !r.needs.some((n) => pool.includes(n))) pool = pool.filter((id) => id !== r.block);
  }

  // 2. Place, most-preferred first, respecting before/apart/early.
  const out = fixed.filter((id) => pool.includes(id));
  const fixedCount = out.length;
  let rest = pool.filter((id) => !out.includes(id));
  const allowedAt = (id: string, position: number, placed: readonly string[], remaining: readonly string[]): boolean => {
    for (const r of mine) {
      if (r.kind === 'before' && id === r.then && remaining.includes(r.first)) return false;
      if (r.kind === 'apart') {
        const inGroup = r.blocks.includes(id);
        if (inGroup && placed.length > 0 && r.blocks.includes(placed[placed.length - 1]!)) return false;
        // Look ahead: group blocks still to place need enough others to sit between them.
        const groupLeft = remaining.filter((b) => r.blocks.includes(b)).length;
        const othersLeft = remaining.length - groupLeft;
        if (groupLeft > othersLeft + (inGroup ? 0 : 1)) return false;
      }
    }
    // Several 'early' rules can compete for the same top slots: if the open
    // rules due within w positions need all the slots left before w, this
    // position must serve one of them.
    const pending = mine.filter(
      (r): r is Extract<PatternRule, { kind: 'early' }> =>
        r.kind === 'early' &&
        [...placed, ...remaining, id].some((b) => r.blocks.includes(b)) &&
        !placed.some((b) => r.blocks.includes(b)),
    );
    for (const r of pending) {
      const due = pending.filter((q) => q.within <= r.within);
      if (due.length >= r.within - (position - fixedCount) && !due.some((q) => q.blocks.includes(id))) return false;
    }
    return true;
  };
  while (rest.length > 0) {
    const position = out.length;
    const pick = rest.find((id) => allowedAt(id, position, out, rest.filter((x) => x !== id)))
      // Nothing fits (e.g. two 'apart' blocks left): take the first that breaks only adjacency.
      ?? rest.find((id) => !mine.some((r) => r.kind === 'before' && id === r.then && rest.includes(r.first) && r.first !== id))
      ?? rest[0]!;
    out.push(pick);
    rest = rest.filter((id) => id !== pick);
  }
  return out;
};

/* ------------------------------------------------------------------ */
/* Check (validation)                                                  */
/* ------------------------------------------------------------------ */

export const checkPatterns = (
  spec: { navigation: { destinations: readonly string[] }; screens: Record<string, { blocks: readonly string[] }> },
  rules: readonly PatternRule[],
  /** Blocks an archetype always opens with; 'early' windows start after them. */
  pinnedFor: (screen: string) => readonly string[] = () => [],
): PatternViolation[] => {
  const out: PatternViolation[] = [];
  const flag = (r: PatternRule, path: string, message: string) =>
    out.push({ rule: r.id, level: r.level ?? 'warn', path, message: `${r.title}: ${message}` });
  const nav = spec.navigation.destinations;

  for (const r of rules) {
    if (r.kind === 'nav-last') {
      const present = r.intents.filter((id) => nav.includes(id));
      const tail = nav.slice(nav.length - present.length);
      if (present.join() !== tail.join()) flag(r, 'navigation.destinations', `${present.join(', ')} should close the list`);
      continue;
    }
    if (r.kind === 'nav-max') {
      if (nav.length > r.max) flag(r, 'navigation.destinations', `${nav.length} destinations, max ${r.max}`);
      continue;
    }
    for (const [screen, { blocks }] of Object.entries(spec.screens)) {
      if (!appliesTo(r, screen)) continue;
      const path = `screens.${screen}.blocks`;
      if (r.kind === 'before') {
        const a = blocks.indexOf(r.first);
        const b = blocks.indexOf(r.then);
        if (a >= 0 && b >= 0 && a > b) flag(r, path, `"${r.first}" is below "${r.then}"`);
      } else if (r.kind === 'apart') {
        blocks.forEach((id, i) => {
          if (i > 0 && r.blocks.includes(id) && r.blocks.includes(blocks[i - 1]!)) flag(r, path, `"${blocks[i - 1]}" and "${id}" are adjacent`);
        });
      } else if (r.kind === 'at-most') {
        const n = blocks.filter((id) => r.blocks.includes(id)).length;
        if (n > r.max) flag(r, path, `${n} of ${r.blocks.join('/')}, max ${r.max}`);
      } else if (r.kind === 'early') {
        const pinned = pinnedFor(screen);
        let lead = 0;
        while (lead < blocks.length && pinned.includes(blocks[lead]!)) lead += 1;
        const first = blocks.findIndex((id) => r.blocks.includes(id));
        if (first >= lead + r.within) flag(r, path, `"${blocks[first]}" is at position ${first + 1}, should be in the first ${lead + r.within}`);
      } else if (r.kind === 'needs') {
        if (blocks.includes(r.block) && !r.needs.some((n) => blocks.includes(n))) flag(r, path, `"${r.block}" without ${r.needs.join(' or ')}`);
      }
    }
  }
  return out;
};
