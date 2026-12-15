import { z } from 'zod/v4';
import { STYLE_DIMS } from '../engine/vector';

/**
 * Schemas for every file in an app directory. The compiler checks each file
 * against them, so a mistake (by a person or an AI) is reported with the file
 * and the field instead of surfacing later as a strange app. The same schemas
 * go into the manifest as JSON Schema, so an AI can write valid files first time.
 */

const unit = z.number().min(0).max(1);
const id = z.string().regex(/^[a-z][a-z0-9-]*$/, 'lowercase letters, digits and dashes, starting with a letter');
const pageRef = id.describe('a page id (its folder name)');
const priority = z.number().min(0).max(10);

export const StyleSchema = z
  .object(Object.fromEntries(STYLE_DIMS.map((d) => [d, unit.optional()])) as Record<(typeof STYLE_DIMS)[number], z.ZodOptional<typeof unit>>)
  .strict()
  .describe('Style vector, each dimension 0..1 (0.5 = neutral). The engine matches it against the brand.');

const Moments = z.enum(['morning', 'evening', 'lapsed', 'classDay', 'newcomer']);

const ActionSchema = z
  .object({
    id: z.string().regex(/^[a-z0-9][a-z0-9-]*$/),
    rank: z.enum(['high', 'medium', 'low']).describe('how much it matters on the page: one high and two medium per screen, extras are demoted'),
    tone: z.enum(['brand', 'neutral', 'danger']).optional().describe('absent = brand; danger for destructive actions'),
    state: z.string().regex(/^[a-z0-9][a-z0-9-]*$/).optional().describe('the screen state it shows in; each state has its own budget, absent = every state'),
  })
  .strict();
const Actions = z.array(ActionSchema).optional().describe('actions offered here, ranked; the button that runs one carries its id (Button action)');

export const PageSchema = z
  .object({
    id: id.optional(),
    label: z.string().min(1).max(24).optional().describe('Short and specific: say what the page holds (no "More", "Misc", "Info")'),
    kind: z.enum(['destination', 'flow', 'detail']).optional(),
    priority: priority.optional().describe('0..10, how much the page matters; 5+ asks for a navigation slot'),
    required: z.boolean().optional(),
    requires: z.string().optional().describe('feature flag'),
    alsoFrom: z.array(pageRef).optional(),
    reach: z.object({ fromHome: z.number().int().min(1).optional(), fromAnywhere: z.number().int().min(1).optional(), why: z.string().optional() }).strict().optional(),
    style: StyleSchema.optional(),
    aliases: z.array(z.string()).optional(),
    order: z.number().optional(),
    actions: Actions,
  })
  .strict();

export const BlockSchema = z
  .object({
    label: z.string().min(1).max(40).optional(),
    describe: z.string().max(280).optional().describe('One or two sentences: what it shows and why a member wants it'),
    props: z.record(z.string().regex(/^[a-z][A-Za-z0-9]*$/), z.string()).optional().describe('prop name -> TypeScript type; every variant takes these props'),
    priority: priority.optional(),
    links: z.array(pageRef).optional(),
    requires: z.string().optional(),
    context: z.object({ boost: z.partialRecord(Moments, z.number()).optional(), matureAfter: z.number().int().min(0).optional() }).strict().optional(),
    style: StyleSchema.optional(),
    aliases: z.array(z.string()).optional(),
    actions: Actions,
  })
  .strict();

export const ComponentSchema = BlockSchema.extend({
  about: pageRef.optional().describe('the page whose content it shows (own-page rule)'),
  on: z.array(pageRef).optional().describe('exactly these pages; skips the routing rules'),
  notOn: z.array(pageRef).optional(),
}).strict();

export const VariantSchema = z
  .object({
    author: z.enum(['developer', 'ai']),
    reviewed: z.boolean().optional().describe('an AI variant is used only once a person sets this to true'),
    label: z.string().min(1).max(40).optional(),
    describe: z.string().max(280).optional(),
    style: StyleSchema.optional(),
    prompt: z.string().optional(),
    model: z.string().optional(),
    requires: z.string().optional(),
  })
  .strict();

export const LayoutSchema = z
  .object({
    label: z.string().min(1).max(40).optional(),
    blocks: z.array(id).optional(),
    minBlocks: z.number().int().min(0).optional(),
    routed: z.boolean().optional(),
    requires: z.string().optional(),
    links: z.array(pageRef).optional(),
    style: StyleSchema.optional(),
    aliases: z.array(z.string()).optional(),
  })
  .strict();

export const FILE_SCHEMAS = {
  page: PageSchema,
  block: BlockSchema,
  component: ComponentSchema,
  variant: VariantSchema,
  layout: LayoutSchema,
} as const;

export type FileKind = keyof typeof FILE_SCHEMAS;

/** Problems with one file's value, as "field: message" lines (empty when valid). */
export const checkFile = (kind: FileKind, value: unknown): string[] => {
  const r = FILE_SCHEMAS[kind].safeParse(value);
  return r.success ? [] : r.error.issues.map((i) => `${i.path.join('.') || '(file)'}: ${i.message}`);
};

/** JSON Schema of each file kind, for the manifest. */
export const jsonSchemas = (): Record<FileKind, unknown> =>
  Object.fromEntries(Object.entries(FILE_SCHEMAS).map(([k, s]) => [k, z.toJSONSchema(s, { unrepresentable: 'any' })])) as Record<FileKind, unknown>;
