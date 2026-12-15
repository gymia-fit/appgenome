import { checkGenome, completeGenome } from './components';
import { upgradeSpec } from './migrate';
import { CONTRAST_RULES, contrastRatio } from './color';
import { definePalettes, traceRoles } from './palettes';
import { checkPatterns } from './patterns';
import { checkReach, checkViability } from './plan';
import { checkDesignRules } from './design-rules';
import { systemForSpec } from './platform-spec';
import { featureOn, findFont, findIntent, findNav, findProfile, findScreen, patternsFor, type Catalog, typeFitFor } from './catalog';
import { AppSpecSchema, EMPHASIS_BUDGET, type AppSpec, type ScreenAction } from './spec';

export type Issue = {
  level: 'error' | 'warning';
  /** Breaks the body plan (engine/plan.ts): never publishable, never forced. */
  lethal?: true;
  code: string;
  message: string;
  path: string;
};

const err = (code: string, path: string, message: string): Issue => ({ level: 'error', code, path, message });
const warn = (code: string, path: string, message: string): Issue => ({ level: 'warning', code, path, message });

/**
 * A screen's ranked actions: ids are unique, at most one high action and two
 * medium ones (EMPHASIS_BUDGET). Emphasis is decided here, per screen, before
 * anything is drawn; the runtime design check counts the drawn buttons too.
 */
export const checkActions = (actions: readonly ScreenAction[], path: string): Issue[] => {
  const issues: Issue[] = [];
  const seen = new Set<string>();
  actions.forEach((action, index) => {
    if (seen.has(action.id)) issues.push(err('action.duplicate', `${path}.${index}`, `action "${action.id}" appears twice`));
    seen.add(action.id);
  });
  // Each state is checked apart: its own actions plus the ones shown in every state.
  const states = [...new Set(actions.map((a) => a.state).filter((s): s is string => s !== undefined))];
  for (const rank of ['high', 'medium'] as const) {
    for (const state of states.length > 0 ? states : [undefined]) {
      const ids = actions.filter((a) => a.rank === rank && (a.state === undefined || a.state === state)).map((a) => a.id);
      if (ids.length > EMPHASIS_BUDGET[rank]) {
        const most = EMPHASIS_BUDGET[rank];
        const where = state ? ` in state "${state}"` : '';
        issues.push(err(`action.${rank}`, path, `${ids.length} ${rank}-emphasis actions${where} (${ids.join(', ')}); a screen holds at most ${most}`));
      }
    }
  }
  return issues;
};

/** Every intent a member can reach: nav destinations, then links from reachable screens. */
export const reachableIntents = (spec: AppSpec, catalog: Catalog): Set<string> => {
  const reached = new Set<string>(spec.navigation.destinations);
  if (spec.navigation.primaryAction) reached.add(spec.navigation.primaryAction);
  let grew = true;
  while (grew) {
    grew = false;
    for (const intent of catalog.intents) {
      if (reached.has(intent.id) || !spec.screens[intent.id]) continue;
      if ((intent.reachableVia ?? []).some((via) => reached.has(via))) {
        reached.add(intent.id);
        grew = true;
      }
    }
  }
  return reached;
};

/**
 * Publish gate. Errors block publishing; warnings are shown to the owner.
 * The chatbot's operations are rejected when they would add an error.
 */
export const validateSpec = (candidate: unknown, catalog: Catalog): Issue[] => {
  // A stored spec from an older version is checked as it is read: upgraded first.
  const parsed = AppSpecSchema.safeParse(upgradeSpec(candidate));
  if (!parsed.success) {
    return parsed.error.issues.map((i) => err('schema', i.path.join('.'), i.message));
  }
  const spec = parsed.data;
  const issues: Issue[] = [];
  const features = spec.brand.features;
  if (spec.brand.profile && !findProfile(catalog, spec.brand.profile)) {
    issues.push(err('profile.unknown', 'brand.profile', `unknown business type "${spec.brand.profile}"`));
  }

  if (spec.components) {
    for (const problem of checkGenome(completeGenome(spec.components, spec.tokens), spec.tokens)) issues.push(err('genome', 'components', problem));
  }

  const nav = findNav(catalog, spec.navigation.archetype);
  if (!nav) {
    issues.push(err('nav.unknown', 'navigation.archetype', `unknown navigation "${spec.navigation.archetype}"`));
  } else {
    const count = spec.navigation.destinations.length;
    if (count < nav.minDestinations || count > nav.maxDestinations) {
      issues.push(
        err('nav.count', 'navigation.destinations', `${nav.label} holds ${nav.minDestinations}-${nav.maxDestinations} destinations, got ${count}`),
      );
    }
    if (spec.navigation.primaryAction && !nav.supportsPrimaryAction) {
      issues.push(err('nav.primaryAction', 'navigation.primaryAction', `${nav.label} has no primary action slot`));
    }
  }

  if (spec.navigation.destinations[0] !== catalog.homeIntent) {
    issues.push(err('nav.home', 'navigation.destinations', `first destination must be "${catalog.homeIntent}"`));
  }
  const seen = new Set<string>();
  spec.navigation.destinations.forEach((id, index) => {
    const path = `navigation.destinations.${index}`;
    if (seen.has(id)) issues.push(err('nav.duplicate', path, `"${id}" appears twice`));
    seen.add(id);
    const intent = findIntent(catalog, id);
    if (!intent) issues.push(err('intent.unknown', path, `unknown intent "${id}"`));
    else if (intent.kind !== 'destination') issues.push(err('nav.kind', path, `"${id}" is a ${intent.kind}, not a destination`));
    else if (!featureOn(features, intent.requiresFeature)) issues.push(err('feature.off', path, `"${id}" needs feature "${intent.requiresFeature}"`));
  });

  for (const [intentId, screen] of Object.entries(spec.screens)) {
    const path = `screens.${intentId}`;
    issues.push(...checkActions(screen.actions ?? [], `${path}.actions`));
    const archetype = findScreen(catalog, screen.archetype);
    if (!archetype) {
      issues.push(err('screen.unknown', path, `unknown screen archetype "${screen.archetype}"`));
      continue;
    }
    if (!featureOn(features, archetype.requiresFeature)) {
      issues.push(err('feature.off', path, `"${archetype.label}" needs feature "${archetype.requiresFeature}"`));
    }
    // Every ranked action must be one the layout or a shown block offers (an edit cannot invent one).
    const offered = new Set([...(archetype.actions ?? []), ...screen.blocks.flatMap((id) => (archetype.blocks ?? []).find((b) => b.id === id)?.actions ?? [])].map((a) => a.id));
    (screen.actions ?? []).forEach((action, index) => {
      if (!offered.has(action.id)) issues.push(err('action.unknown', `${path}.actions.${index}`, `"${archetype.label}" offers no action "${action.id}" with these blocks`));
    });
    if (archetype.intent !== intentId) {
      issues.push(err('screen.intent', path, `"${archetype.id}" renders "${archetype.intent}", not "${intentId}"`));
    }
    const allowed = new Map((archetype.blocks ?? []).map((b) => [b.id, b]));
    const blockSeen = new Set<string>();
    screen.blocks.forEach((blockId, index) => {
      const block = allowed.get(blockId);
      if (!block) issues.push(err('block.unknown', `${path}.blocks.${index}`, `"${archetype.label}" has no block "${blockId}"`));
      else if (!featureOn(features, block.requiresFeature)) issues.push(err('feature.off', `${path}.blocks.${index}`, `block "${blockId}" needs feature "${block.requiresFeature}"`));
      if (blockSeen.has(blockId)) issues.push(err('block.duplicate', `${path}.blocks.${index}`, `block "${blockId}" appears twice`));
      blockSeen.add(blockId);
    });
    if ((archetype.blocks?.length ?? 0) > 0 && screen.blocks.length < (archetype.minBlocks ?? 1)) {
      issues.push(err('block.min', `${path}.blocks`, `"${archetype.label}" needs at least ${archetype.minBlocks ?? 1} blocks`));
    }
  }

  const reached = reachableIntents(spec, catalog);
  for (const intent of catalog.intents) {
    if (!featureOn(features, intent.requiresFeature)) continue;
    if (!spec.screens[intent.id]) {
      issues.push(err('screen.missing', `screens.${intent.id}`, `no screen for "${intent.id}"`));
    } else if (intent.required && !reached.has(intent.id)) {
      issues.push(err('intent.unreachable', `screens.${intent.id}`, `required screen "${intent.label}" cannot be reached`));
    } else if (intent.kind === 'destination' && !reached.has(intent.id) && intent.requiresFeature) {
      // The owner switched this feature on: members must be able to find it.
      issues.push(err('intent.hidden', `screens.${intent.id}`, `"${intent.label}" is switched on but members cannot reach it`));
    } else if (intent.kind === 'destination' && !reached.has(intent.id)) {
      issues.push(warn('intent.hidden', `screens.${intent.id}`, `"${intent.label}" is built but not reachable`));
    }
  }

  const colors = spec.tokens.colors;
  for (const rule of CONTRAST_RULES) {
    const ratio = contrastRatio(colors[rule.fg], colors[rule.bg]);
    if (ratio < rule.min) {
      issues.push(err('contrast', `tokens.colors.${rule.fg}`, `${rule.fg} on ${rule.bg} is ${ratio.toFixed(2)}:1, needs ${rule.min}:1`));
    }
  }

  // Palette first: every role is a tone of one of the brand's palettes, never a colour of its own.
  const palettes = definePalettes({ primary: spec.brand.primary, accent: spec.brand.accent ?? spec.brand.secondary, warmth: spec.brand.vector.warmth });
  // Brand and accent are both the brand's colours: a role may take either (stored version 1 specs put the soft fill in the accent hue).
  const brandSide = (p: string) => p === 'brand' || p === 'accent';
  const swapped = (role: keyof typeof colors) =>
    traceRoles(colors, { ...palettes, brand: palettes.accent, accent: palettes.brand }).find((x) => x.role === role)?.onPalette ?? false;
  for (const t of traceRoles(colors, palettes)) {
    if (!t.onPalette && !(brandSide(t.palette) && swapped(t.role))) issues.push(err('palette.off', `tokens.colors.${t.role}`, `${t.role} (${t.hex}) is not a tone of the ${t.palette} palette`));
  }

  for (const v of checkDesignRules(systemForSpec(spec, typeFitFor(catalog, spec.tokens.font)), spec.brand.scheme)) {
    issues.push(v.level === 'warn' ? warn(`design.${v.rule}`, 'tokens', v.message) : err(`design.${v.rule}`, 'tokens', v.message));
  }

  for (const v of checkPatterns(spec, patternsFor(catalog, spec.brand.profile), (screen) => {
    const archetype = findScreen(catalog, spec.screens[screen]?.archetype ?? '');
    return (archetype?.blocks ?? []).filter((b) => b.pinned).map((b) => b.id);
  })) {
    issues.push(v.level === 'error' ? err(`pattern.${v.rule}`, v.path, v.message) : warn(`pattern.${v.rule}`, v.path, v.message));
  }

  for (const v of checkViability(spec, catalog)) issues.push({ ...err(v.code, v.path, v.message), lethal: true });
  for (const v of checkReach(spec, catalog)) issues.push(err(v.code, v.path, v.message));

  if (!findFont(catalog, spec.tokens.font)) issues.push(err('font.unknown', 'tokens.font', `unknown font pairing "${spec.tokens.font}"`));
  if (!catalog.tones.some((t) => t.id === spec.copy.tone)) issues.push(err('tone.unknown', 'copy.tone', `unknown tone "${spec.copy.tone}"`));

  return issues;
};

export const hasErrors = (issues: readonly Issue[]): boolean => issues.some((i) => i.level === 'error');
