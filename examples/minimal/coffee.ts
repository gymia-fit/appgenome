/**
 * The smallest useful appgenome program: no UI, no images, no Rust.
 *
 * A coffee shop catalog with three screens, two navigation models and two
 * home layouts. Two shops with different style vectors get two different
 * app specs; one chat line edits one of them; the validator checks both.
 *
 *   npm run example:minimal
 */
import { parseInstruction } from '../../src/engine/chat';
import { generateSpec, structuralDistance } from '../../src/engine/generate';
import { applyOps } from '../../src/engine/ops';
import type { AppSpec } from '../../src/engine/spec';
import { validateSpec } from '../../src/engine/validate';
import { vec } from '../../src/engine/vector';
import { coffee } from './catalog';

const summary = (spec: AppSpec) =>
  [
    `${spec.brand.name}`,
    `  ${spec.brand.scheme} · ${spec.tokens.font} font · ${spec.copy.tone} tone · accent ${spec.tokens.colors.accent}`,
    `  nav ${spec.navigation.archetype}: ${spec.navigation.destinations.join(' / ')}${spec.navigation.primaryAction ? `  [+ ${spec.navigation.primaryAction}]` : ''}`,
    `  menu ${spec.screens.menu?.archetype} [${spec.screens.menu?.blocks.join(', ')}]`,
  ].join('\n');

// 1. Two shops: only the style vector, colour and features differ.
const kiosk = generateSpec(
  { id: 'kiosk', name: 'Kiosk Kids', primary: '#ff7a00', vector: vec({ energy: 0.9, playfulness: 0.9, density: 0.8, warmth: 0.8 }), features: {} },
  coffee,
);
const roastery = generateSpec(
  { id: 'roastery', name: 'Slow Roastery', primary: '#5b4636', vector: vec({ calm: 0.95, minimalism: 0.9, premium: 0.85, density: 0.15 }), features: {} },
  coffee,
  { others: [kiosk] },
);
console.log(summary(kiosk));
console.log(summary(roastery));
console.log(`\nstructural distance ${structuralDistance(kiosk, roastery).toFixed(2)}`);

// 2. The owner talks to their app. Chat -> typed ops -> validated edit.
const parsed = parseInstruction('make it light and use the serif font', kiosk, coffee);
console.log(`\nchat understood: ${parsed.understood.join('; ')}`);
const edited = applyOps(kiosk, parsed.ops, coffee);
console.log(summary(edited.spec));
console.log(`locked by the owner: ${edited.spec.locks.join(', ')}`);

// 3. Nothing ships that breaks a rule.
for (const spec of [kiosk, roastery, edited.spec]) {
  const issues = validateSpec(spec, coffee);
  console.log(`${spec.brand.name}: ${issues.length === 0 ? 'valid' : issues.map((i) => `${i.level} ${i.code}`).join('; ')}`);
}
