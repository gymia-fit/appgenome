/**
 * What the screen scripts (shots, design-check) share: the app's rules, the
 * audit sent into the page, the deep (interaction) rules, and the exit code.
 *
 *   --strict          warnings count as errors
 *   --max-warnings N  fail past N warnings (default: no limit)
 *   --json            write findings as JSON lines
 *   --deep            also run the interaction rules (keyboard focus)
 *   RULES=path.ts     another rules file (default appgenome.rules.ts)
 */
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import type { Page } from 'playwright';
import { paramOf, resolveRules, type RuleConfig } from '../src/rules/config';
import type { ResolvedRules, Severity } from '../src/rules/types';
import { auditDom, DESIGN_RULES, type DesignFinding } from '../src/runtime/design-audit';

const argv = process.argv.slice(2);
const flag = (name: string) => argv.includes(name);
const value = (name: string) => {
  const i = argv.indexOf(name);
  return i >= 0 ? argv[i + 1] : undefined;
};

export const OPTIONS = {
  strict: flag('--strict'),
  json: flag('--json'),
  deep: flag('--deep'),
  maxWarnings: value('--max-warnings') === undefined ? Infinity : Number(value('--max-warnings')),
};

/** The rules file's config, resolved without a theme (pages that have a provider send their own). */
export const loadRules = async (): Promise<ResolvedRules> => {
  const file = resolve(process.env.RULES ?? 'appgenome.rules.ts');
  const config = ((await import(pathToFileURL(file).href)) as { default: RuleConfig }).default;
  return resolveRules({ app: config });
};

/** Before any page loads: the __name shim tsx needs, the overlay off, the audit installed as window.__auditDom. */
export const preparePage = async (page: Page): Promise<void> => {
  await page.addInitScript('window.__name = (f) => f; window.__APPGENOME_DESIGN_CHECK__ = false;');
  await page.addInitScript(`window.__auditDom = ${auditDom.toString()};`);
};

/**
 * Audits the page: with the rules the page's own provider resolved (its brand and
 * theme) when it has one, else the rules file's. Scope suppressions come back
 * flagged and are never counted.
 */
export const auditPage = async (page: Page, fallback: ResolvedRules): Promise<DesignFinding[]> =>
  page.evaluate(
    ({ fallback: given, rules }) => {
      const w = window as unknown as { __auditDom: typeof auditDom; __APPGENOME_RULES__?: ResolvedRules };
      return w.__auditDom(document, { rules, resolved: w.__APPGENOME_RULES__ ?? given });
    },
    { fallback, rules: DESIGN_RULES },
  );

/**
 * The deep rule focus-visible: tab through the first controls and check each
 * shows a focus ring (an outline or a shadow it does not have unfocused).
 */
export const focusFindings = async (page: Page, resolved: ResolvedRules): Promise<DesignFinding[]> => {
  if (resolved.rules['focus-visible']?.level === 'off') return [];
  const out: DesignFinding[] = [];
  const sample = paramOf<number>(resolved, 'focus-visible', 'sample');
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur?.());
  for (let i = 0; i < sample; i++) {
    await page.keyboard.press('Tab');
    const f = await page.evaluate(async () => {
      const el = document.activeElement as HTMLElement | null;
      if (!el || el === document.body || el.closest('[data-design-check]')) return null;
      const ring = (n: Element) => {
        const cs = getComputedStyle(n);
        return (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0) || cs.boxShadow !== 'none';
      };
      // A field may draw focus on its box instead (thicker accent border): compare the
      // element and its nearest wrappers focused and blurred; any visible change counts.
      const chain: Element[] = [];
      for (let n: Element | null = el; n && chain.length < 4; n = n.parentElement) chain.push(n);
      const look = () => chain.map((n) => { const cs = getComputedStyle(n); return [cs.borderColor, cs.borderWidth, cs.outlineStyle, cs.outlineColor, cs.boxShadow, cs.backgroundColor].join('|'); }).join('/');
      const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const focusedLook = look();
      el.blur();
      await frame();
      const blurredLook = look();
      el.focus();
      await frame();
      const visible = ring(el) || focusedLook !== blurredLook;
      const name = (el.getAttribute('aria-label') || el.innerText || el.tagName).replace(/\s+/g, ' ').trim().slice(0, 40);
      return visible ? null : { rule: 'focus-visible', message: `'${name}' shows no focus ring when tabbed to`, fix: '', detail: name };
    });
    if (f) out.push({ ...f, fix: 'Keep the browser focus outline, or draw one with the accent colour when the control is focused.', severity: resolved.rules['focus-visible']?.level as Severity });
  }
  return out;
};

export type Located = DesignFinding & { where: string };

/** Prints findings and sets the exit code: errors fail, warnings only with --strict or past --max-warnings. */
export const finish = (findings: readonly Located[], fixOf: (rule: string) => string): void => {
  const live = findings.filter((f) => !f.suppressed);
  for (const f of live) {
    if (OPTIONS.json) console.log(JSON.stringify({ rule: f.rule, severity: f.severity ?? 'error', where: f.where, message: f.message, selector: f.selector }));
    else console.log(`${f.severity ?? 'error'} [${f.rule}] ${f.where}: ${f.message}\n    fix: ${f.fix || fixOf(f.rule)}${f.selector ? `\n    at ${f.selector}` : ''}`);
  }
  const by = (s: Severity) => live.filter((f) => (f.severity ?? 'error') === s);
  const errors = by('error').length + (OPTIONS.strict ? by('warn').length : 0);
  const warnings = OPTIONS.strict ? 0 : by('warn').length;
  const totals: Record<string, number> = {};
  for (const f of live) if ((f.severity ?? 'error') !== 'info') totals[f.rule] = (totals[f.rule] ?? 0) + 1;
  if (!OPTIONS.json) {
    console.log('\ntotals', totals);
    console.log(`${by('error').length} errors, ${by('warn').length} warnings, ${by('info').length} advice, ${findings.length - live.length} silenced by a scope`);
  }
  process.exitCode = errors > 0 || warnings > OPTIONS.maxWarnings ? 1 : 0;
};
