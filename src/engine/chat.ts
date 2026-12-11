import type { Catalog } from './catalog';
import type { Op } from './ops';
import type { AppSpec } from './spec';
import type { StyleDim } from './vector';

/**
 * Owner instruction -> operations.
 *
 * Production wires an LLM here: send the instruction, the current spec and
 * the catalog, ask for `Op[]` JSON, then pass the result to `applyOps`, which
 * validates every op. This rule-based parser is the offline stand-in, so the
 * repository works without any API key and tests stay deterministic.
 */

export type ChatAdapter = (instruction: string, spec: AppSpec, catalog: Catalog) => Promise<unknown[]>;

export type ParseResult = { ops: Op[]; understood: string[]; unknown: boolean };

const NAMED_COLORS: Record<string, `#${string}`> = {
  red: '#e5322d', crimson: '#c8102e', orange: '#ff6a13', amber: '#f2a900', gold: '#c9a227', yellow: '#f5c518',
  green: '#2e9e5b', sage: '#7a9e7e', teal: '#0f8b8d', blue: '#2563eb', navy: '#1e3a8a', purple: '#7c3aed',
  violet: '#8b5cf6', pink: '#ec4899', rose: '#e11d48', coral: '#ff6f61', black: '#1c1c1c', brown: '#8b5a2b',
};

const STYLE_WORDS: ReadonlyArray<{ words: RegExp; dims: ReadonlyArray<[StyleDim, number]>; label: string }> = [
  { words: /\b(bold(er)?|more energy|energetic|aggressive|intense|hard(er)?|louder)\b/, dims: [['energy', 0.25], ['calm', -0.25]], label: 'more energy' },
  { words: /\b(calm(er)?|soft(er)?|relax(ed|ing)?|gentle|quiet(er)?|zen)\b/, dims: [['calm', 0.25], ['energy', -0.25]], label: 'calmer' },
  { words: /\b(minimal|clean(er)?|simpl(er|e)|less clutter)\b/, dims: [['minimalism', 0.25], ['density', -0.2]], label: 'more minimal' },
  { words: /\b(dens(er|e)|more info(rmation)?|more data|busier)\b/, dims: [['density', 0.25], ['minimalism', -0.2]], label: 'denser' },
  { words: /\b(warm(er)?|cosy|cozy|welcoming)\b/, dims: [['warmth', 0.25]], label: 'warmer' },
  { words: /\b(fun(nier)?|playful|round(er)?)\b/, dims: [['playfulness', 0.25]], label: 'more playful' },
  { words: /\b(premium|luxur(y|ious)|exclusive|classy)\b/, dims: [['premium', 0.25]], label: 'more premium' },
  { words: /\b(social|community feel|together)\b/, dims: [['community', 0.25]], label: 'more social' },
];

const matchAlias = (text: string, aliases: readonly string[] | undefined, label: string): boolean =>
  [label.toLowerCase(), ...(aliases ?? [])].some((a) => new RegExp(`\\b${a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`).test(text));

export const parseInstruction = (instruction: string, spec: AppSpec, catalog: Catalog): ParseResult => {
  const text = instruction.toLowerCase().trim();
  const ops: Op[] = [];
  const understood: string[] = [];

  const rename = instruction.match(/\b(?:rename|call it|name it)\s+(?:to\s+)?["']?([^"'\n]{1,30})["']?\s*$/i);
  if (rename?.[1]) {
    ops.push({ op: 'rename', name: rename[1].trim() });
    understood.push(`rename to "${rename[1].trim()}"`);
    return { ops, understood, unknown: false };
  }

  const hex = text.match(/#[0-9a-f]{6}\b/);
  const named = Object.keys(NAMED_COLORS).find((c) => new RegExp(`\\b${c}\\b`).test(text));
  if (hex || (named && /\b(colou?r|accent|brand|primary|make it|use)\b/.test(text))) {
    const color = (hex?.[0] as `#${string}` | undefined) ?? NAMED_COLORS[named!]!;
    ops.push({ op: 'setPrimaryColor', color });
    understood.push(`brand colour ${color}`);
  }

  // "we're a crossfit box", "it's a yoga studio": the kind of business.
  for (const profile of catalog.profiles ?? []) {
    if (profile.id !== spec.brand.profile && (profile.aliases ?? []).some((a) => new RegExp(`\\b${a}\\b`).test(text))) {
      ops.push({ op: 'setProfile', profile: profile.id });
      understood.push(`business type: ${profile.label}`);
      break;
    }
  }

  const design: { density?: 'compact' | 'regular' | 'airy'; shape?: 'sharp' | 'soft' | 'round'; elevation?: 'border' | 'tone' | 'shadow' } = {};
  if (/\b(round(er)?|rounded|pill|bubbly)\b.*\b(corners?|buttons?|cards?|shapes?)\b|\brounder\b/.test(text)) design.shape = 'round';
  else if (/\b(sharp(er)?|square|squared|boxy)\b/.test(text)) design.shape = 'sharp';
  if (/\b(no borders?|borderless|without borders?|remove (the )?borders?|flat)\b/.test(text)) design.elevation = 'tone';
  else if (/\b(shadows?|raised|floating cards?)\b/.test(text)) design.elevation = 'shadow';
  else if (/\b(borders?|outlines?|outlined)\b/.test(text)) design.elevation = 'border';
  if (/\b(more (white ?)?space|spacious|airy|breathing room|less cramped)\b/.test(text)) design.density = 'airy';
  else if (/\b(compact|tighter|denser|more on screen|less space)\b/.test(text)) design.density = 'compact';
  if (Object.keys(design).length > 0) {
    ops.push({ op: 'setDesign', ...design });
    understood.push(Object.entries(design).map(([k, v]) => `${k}: ${v}`).join(', '));
  }

  if (/\b(dark mode|dark theme|dark background|go dark|make it dark|darker)\b/.test(text)) {
    ops.push({ op: 'setScheme', scheme: 'dark' });
    understood.push('dark scheme');
  } else if (/\b(light mode|light theme|light background|go light|make it light|lighter|brighter)\b/.test(text)) {
    ops.push({ op: 'setScheme', scheme: 'light' });
    understood.push('light scheme');
  }

  for (const nav of catalog.navs) {
    if (nav.id !== spec.navigation.archetype && matchAlias(text, nav.aliases, nav.label) && /\b(use|switch|want|try|navigation|nav|give)\b/.test(text)) {
      ops.push({ op: 'setNavArchetype', archetype: nav.id });
      understood.push(`navigation: ${nav.label}`);
      break;
    }
  }

  for (const screen of catalog.screens) {
    const intent = catalog.intents.find((i) => i.id === screen.intent);
    if (!intent || spec.screens[intent.id]?.archetype === screen.id) continue;
    if (matchAlias(text, screen.aliases, screen.label) && matchAlias(text, intent.aliases, intent.label)) {
      ops.push({ op: 'setScreenArchetype', intent: intent.id, archetype: screen.id });
      understood.push(`${intent.label}: ${screen.label}`);
    }
  }

  const blockVerb = text.match(/\b(move|put|show|remove|hide|drop|add)\b/);
  if (blockVerb) {
    for (const [intentId, screen] of Object.entries(spec.screens)) {
      const archetype = catalog.screens.find((s) => s.id === screen.archetype);
      for (const block of archetype?.blocks ?? []) {
        if (block.pinned || !matchAlias(text, block.aliases, block.label)) continue;
        const verb = blockVerb[1];
        if ((verb === 'remove' || verb === 'hide' || verb === 'drop') && screen.blocks.includes(block.id)) {
          ops.push({ op: 'removeBlock', intent: intentId, block: block.id });
          understood.push(`remove ${block.label}`);
        } else if (verb === 'add' && !screen.blocks.includes(block.id)) {
          ops.push({ op: 'addBlock', intent: intentId, block: block.id });
          understood.push(`add ${block.label}`);
        } else if ((verb === 'move' || verb === 'put' || verb === 'show') && /\b(top|first|up)\b/.test(text)) {
          const pinnedCount = (archetype?.blocks ?? []).filter((b) => b.pinned && screen.blocks.includes(b.id)).length;
          if (!screen.blocks.includes(block.id)) ops.push({ op: 'addBlock', intent: intentId, block: block.id });
          ops.push({ op: 'moveBlock', intent: intentId, block: block.id, to: pinnedCount });
          understood.push(`${block.label} to the top`);
        }
        break;
      }
    }
  }

  for (const font of catalog.fonts) {
    if (font.id !== spec.tokens.font && /\b(font|type|typography|letters?)\b/.test(text) && matchAlias(text, font.aliases, font.label)) {
      ops.push({ op: 'setFont', font: font.id });
      understood.push(`font: ${font.label}`);
      break;
    }
  }

  const styleAllowed = ops.every((o) => o.op !== 'setFont') || !/\bfont\b/.test(text);
  if (styleAllowed && !ops.some((o) => o.op === 'setScheme' && /darker|lighter/.test(text))) {
    for (const style of STYLE_WORDS) {
      if (!style.words.test(text)) continue;
      for (const [dim, delta] of style.dims) ops.push({ op: 'nudgeStyle', dim, delta });
      understood.push(style.label);
    }
  }

  return { ops, understood, unknown: ops.length === 0 };
};
