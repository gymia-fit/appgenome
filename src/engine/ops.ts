import { canaliseGenome } from './components';
import { z } from 'zod';
import { derivePalette } from './color';
import { findNav, findProfile, findScreen, type Catalog } from './catalog';
import { fingerprintOf, generateSpec, orderBlocks } from './generate';
import { SchemeSchema, type AppSpec, type Lock } from './spec';
import { hasErrors, validateSpec, type Issue } from './validate';
import { nudge, STYLE_DIMS } from './vector';

/**
 * The only way an owner (or the chatbot acting for them) changes an app.
 * An LLM is asked to emit these as JSON; each one is schema-checked, applied
 * to a draft and validated. An op that would add a publish error is rejected
 * and the draft rolls back, so the chatbot can never ship a broken app.
 */

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/) as unknown as z.ZodType<`#${string}`>;

export const OpSchema = z.discriminatedUnion('op', [
  z.object({ op: z.literal('setPrimaryColor'), color: hex }),
  z.object({ op: z.literal('setScheme'), scheme: SchemeSchema }),
  z.object({ op: z.literal('nudgeStyle'), dim: z.enum(STYLE_DIMS), delta: z.number().min(-1).max(1) }),
  z.object({ op: z.literal('setNavArchetype'), archetype: z.string() }),
  z.object({ op: z.literal('setDestinations'), destinations: z.array(z.string()).min(1) }),
  z.object({ op: z.literal('setScreenArchetype'), intent: z.string(), archetype: z.string() }),
  z.object({ op: z.literal('moveBlock'), intent: z.string(), block: z.string(), to: z.number().int().min(0) }),
  z.object({ op: z.literal('addBlock'), intent: z.string(), block: z.string() }),
  z.object({ op: z.literal('removeBlock'), intent: z.string(), block: z.string() }),
  z.object({ op: z.literal('setFont'), font: z.string() }),
  z.object({ op: z.literal('setProfile'), profile: z.string().nullable() }),
  z.object({
    op: z.literal('setDesign'),
    density: z.enum(['compact', 'regular', 'airy']).optional(),
    shape: z.enum(['sharp', 'soft', 'round']).optional(),
    elevation: z.enum(['border', 'tone', 'shadow']).optional(),
  }),
  z.object({ op: z.literal('setTone'), tone: z.string() }),
  z.object({ op: z.literal('rename'), name: z.string().min(1).max(30), tagline: z.string().max(80).optional() }),
]);
export type Op = z.infer<typeof OpSchema>;

export type OpResult = {
  spec: AppSpec;
  applied: Op[];
  rejected: { op: unknown; reason: string }[];
  issues: Issue[];
};

const withLock = (spec: AppSpec, ...locks: Lock[]): AppSpec => ({
  ...spec,
  locks: [...new Set([...spec.locks, ...locks])],
});

const refingerprint = (spec: AppSpec): AppSpec => ({ ...spec, fingerprint: fingerprintOf(spec) });

const setBlocks = (spec: AppSpec, intent: string, blocks: string[]): AppSpec => {
  const screen = spec.screens[intent];
  if (!screen) throw new Error(`app has no "${intent}" screen`);
  return withLock({ ...spec, screens: { ...spec.screens, [intent]: { ...screen, blocks } } }, `blocks:${intent}`);
};

/** Applies one op. Throws with a human-readable reason when it cannot apply. */
export const applyOp = (spec: AppSpec, op: Op, catalog: Catalog): AppSpec => {
  switch (op.op) {
    case 'setPrimaryColor': {
      const brand = { ...spec.brand, primary: op.color };
      const colors = derivePalette(op.color, spec.brand.scheme, spec.brand.vector.warmth, { elevation: spec.tokens.elevation });
      return withLock({ ...spec, brand, tokens: { ...spec.tokens, colors } }, 'colors');
    }
    case 'setScheme': {
      const colors = derivePalette(spec.brand.primary, op.scheme, spec.brand.vector.warmth, { elevation: spec.tokens.elevation });
      return withLock({ ...spec, brand: { ...spec.brand, scheme: op.scheme }, tokens: { ...spec.tokens, colors } }, 'scheme', 'colors');
    }
    case 'setDesign': {
      // Owner picks a design intent; every size is re-derived by the design rules.
      const { op: _op, ...change } = op;
      const tokens = { ...spec.tokens, ...change };
      const colors = change.elevation && change.elevation !== spec.tokens.elevation && !spec.locks.includes('colors')
        ? derivePalette(spec.brand.primary, spec.brand.scheme, spec.brand.vector.warmth, { elevation: change.elevation })
        : tokens.colors;
      const components = spec.components ? canaliseGenome(spec.components, tokens) : undefined;
      return withLock({ ...spec, tokens: { ...tokens, colors }, ...(components ? { components } : {}) }, 'design');
    }
    case 'setProfile': {
      // A new kind of business: swap the old type's default features for the new one's,
      // keep any the owner set differently, and re-match everything that is not locked.
      const next = op.profile === null ? undefined : findProfile(catalog, op.profile);
      if (op.profile !== null && !next) throw new Error(`unknown business type "${op.profile}"`);
      const old = findProfile(catalog, spec.brand.profile)?.features ?? {};
      const own = Object.fromEntries(Object.entries(spec.brand.features).filter(([k, v]) => old[k] !== v));
      const features = { ...(next?.features ?? {}), ...own };
      return generateSpec({ ...spec.brand, profile: op.profile, features }, catalog, { previous: spec });
    }
    case 'nudgeStyle': {
      // Re-match everything that is not locked; edited parts stay put.
      const vector = nudge(spec.brand.vector, op.dim, op.delta);
      return generateSpec({ ...spec.brand, vector }, catalog, { previous: spec });
    }
    case 'setNavArchetype': {
      const nav = findNav(catalog, op.archetype);
      if (!nav) throw new Error(`unknown navigation "${op.archetype}"`);
      const destinations = spec.navigation.destinations.slice(0, nav.maxDestinations);
      const primaryAction = nav.supportsPrimaryAction ? catalog.primaryActionIntent : null;
      return withLock({ ...spec, navigation: { archetype: nav.id, destinations, primaryAction } }, 'navigation', 'destinations');
    }
    case 'setDestinations':
      return withLock({ ...spec, navigation: { ...spec.navigation, destinations: op.destinations } }, 'destinations');
    case 'setScreenArchetype': {
      const archetype = findScreen(catalog, op.archetype);
      if (!archetype || archetype.intent !== op.intent) throw new Error(`"${op.archetype}" is not a ${op.intent} screen`);
      const blocks = orderBlocks(archetype, spec.brand.vector, spec.brand.features, findProfile(catalog, spec.brand.profile)?.blocks);
      return withLock({ ...spec, screens: { ...spec.screens, [op.intent]: { archetype: archetype.id, blocks } } }, `screen:${op.intent}`);
    }
    case 'moveBlock': {
      const blocks = [...(spec.screens[op.intent]?.blocks ?? [])];
      const from = blocks.indexOf(op.block);
      if (from < 0) throw new Error(`"${op.block}" is not on the ${op.intent} screen`);
      blocks.splice(from, 1);
      blocks.splice(Math.min(op.to, blocks.length), 0, op.block);
      return setBlocks(spec, op.intent, blocks);
    }
    case 'addBlock': {
      const blocks = spec.screens[op.intent]?.blocks ?? [];
      if (blocks.includes(op.block)) throw new Error(`"${op.block}" is already on the ${op.intent} screen`);
      return setBlocks(spec, op.intent, [...blocks, op.block]);
    }
    case 'removeBlock': {
      const blocks = spec.screens[op.intent]?.blocks ?? [];
      if (!blocks.includes(op.block)) throw new Error(`"${op.block}" is not on the ${op.intent} screen`);
      return setBlocks(spec, op.intent, blocks.filter((b) => b !== op.block));
    }
    case 'setFont':
      return withLock({ ...spec, tokens: { ...spec.tokens, font: op.font } }, 'font');
    case 'setTone':
      return withLock({ ...spec, copy: { tone: op.tone } }, 'tone');
    case 'rename':
      return { ...spec, brand: { ...spec.brand, name: op.name, tagline: op.tagline ?? spec.brand.tagline } };
  }
};

const errorKeys = (issues: readonly Issue[]) =>
  new Set(issues.filter((i) => i.level === 'error').map((i) => `${i.code}@${i.path}`));

/** Applies ops in order; any op that throws or adds a publish error is rolled back. */
export const applyOps = (spec: AppSpec, rawOps: readonly unknown[], catalog: Catalog): OpResult => {
  let current = spec;
  let currentErrors = errorKeys(validateSpec(current, catalog));
  const applied: Op[] = [];
  const rejected: OpResult['rejected'] = [];

  for (const raw of rawOps) {
    const parsed = OpSchema.safeParse(raw);
    if (!parsed.success) {
      rejected.push({ op: raw, reason: parsed.error.issues.map((i) => i.message).join('; ') });
      continue;
    }
    try {
      const next = refingerprint(applyOp(current, parsed.data, catalog));
      const issues = validateSpec(next, catalog);
      const added = issues.filter((i) => i.level === 'error' && !currentErrors.has(`${i.code}@${i.path}`));
      if (added.length > 0) {
        rejected.push({ op: raw, reason: added.map((i) => i.message).join('; ') });
        continue;
      }
      current = next;
      currentErrors = errorKeys(issues);
      applied.push(parsed.data);
    } catch (error) {
      rejected.push({ op: raw, reason: error instanceof Error ? error.message : String(error) });
    }
  }
  const issues = validateSpec(current, catalog);
  return { spec: current, applied, rejected, issues };
};

export const canPublish = (spec: AppSpec, catalog: Catalog): boolean => !hasErrors(validateSpec(spec, catalog));

/** How far below the best score a shuffle may pick (archetype affinities span roughly 0–1). */
export const SHUFFLE_EXPLORE = 0.3;

/**
 * Another valid layout for the same brand: a new seed widens every structural pick
 * and samples a new component genome. Locks still hold, colours, fonts and voice stay.
 * Tries seeds until the validator finds no error, so a shuffle never ships a broken app.
 */
export const shuffleSpec = (spec: AppSpec, catalog: Catalog, seed: number): AppSpec => {
  // Identity stays put: only structure and component genes move.
  const identity: Lock[] = ['colors', 'font', 'tone', 'scheme', 'design'];
  const held = { ...spec, locks: [...new Set([...spec.locks, ...identity])] };
  for (let i = 0; i < 24; i++) {
    const raw = generateSpec({ ...spec.brand, seed: (seed + i * 7919) >>> 0 }, catalog, { previous: held, explore: SHUFFLE_EXPLORE });
    const next = { ...raw, locks: spec.locks };
    if (!validateSpec(next, catalog).some((x) => x.level === 'error')) return next;
  }
  return spec;
};
