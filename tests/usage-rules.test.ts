import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { COMPONENT_GUIDANCE } from '../src/docs/guidance';
import { RULEBOOK } from '../src/rules/registry';
import { USAGE_RULES, USAGE_RULES_OF, type UsageRuleId } from '../src/rules/usage';
import { createDesignRegistry } from '../src/runtime/design-registry';

/** For every usage rule: facts that break it, and facts that keep it. */
const CASES: Record<UsageRuleId, { bad: Record<string, number | string>; good: Record<string, number | string> }> = {
  'use-button-label': { bad: { label: 'OK' }, good: { label: 'Save changes' } },
  'use-chip-label': { bad: { label: 'Every class this coming week' }, good: { label: 'Yoga' } },
  'use-switch-label': { bad: { label: 'Disable sounds' }, good: { label: 'Sounds' } },
  'use-checkbox-label': { bad: { label: 'Do not email me' }, good: { label: 'Email me class changes' } },
  'use-slider-steps': { bad: { label: 'Weight', min: 0, max: 200, step: 1 }, good: { label: 'Effort', min: 1, max: 10, step: 1 } },
  'use-spinner-label': { bad: { label: '' }, good: { label: 'Saving workout' } },
  'use-field-error': { bad: { label: 'Email', error: 'Invalid email' }, good: { label: 'Email', error: 'Enter an email address with an @' } },
  'use-avatar-name': { bad: { name: '' }, good: { name: 'Ada Lovelace' } },
  'use-steps-count': { bad: { count: 12 }, good: { count: 4 } },
  'use-tab-labels': { bad: { labels: 'ALL\nMINE' }, good: { labels: 'All\nMine' } },
  'use-banner-action': { bad: { action: 'OK', hasAction: 1 }, good: { action: 'Update payment', hasAction: 1 } },
  'use-accordion-count': { bad: { count: 1 }, good: { count: 4 } },
  'use-stat-tone': { bad: { label: 'Spent', tone: 'danger', caption: '' }, good: { label: 'Spent', tone: 'danger', caption: 'over budget' } },
  'use-meter-max': { bad: { label: 'Passes', max: 0 }, good: { label: 'Passes', max: 10 } },
  'use-week-days': { bad: { count: 5 }, good: { count: 7 } },
  'use-empty-action': { bad: { action: 'Show all', hasAction: 0 }, good: { action: 'Show all', hasAction: 1 } },
  'use-hero-cta': { bad: { cta: 'Start', hasPress: 0 }, good: { cta: 'Start', hasPress: 1 } },
  'use-shelf-length': { bad: { count: 24, title: 'Programs' }, good: { count: 6, title: 'Programs' } },
  'use-dialog-wording': { bad: { title: 'Are you sure?', confirm: 'Delete plan' }, good: { title: 'Delete this plan?', confirm: 'Delete plan' } },
  'use-stepper-limits': { bad: { label: 'Guests', hasMax: 0 }, good: { label: 'Guests', hasMax: 1 } },
  'use-avatars-max': { bad: { shown: 8 }, good: { shown: 4 } },
  'use-action-sheet': { bad: { title: 'Leg day', count: 4, destructiveAt: 3 }, good: { title: 'Leg day', count: 4, destructiveAt: 0 } },
  'use-menu-icons': { bad: { label: 'More', count: 3, withIcon: 1 }, good: { label: 'More', count: 3, withIcon: 3 } },
  'use-fab-menu-count': { bad: { count: 1 }, good: { count: 3 } },
  'use-time-slots': { bad: { label: 'Time', count: 3, sorted: 0 }, good: { label: 'Time', count: 3, sorted: 1 } },
  'use-carousel-count': { bad: { label: 'Coaches', count: 9 }, good: { label: 'Coaches', count: 4 } },
  'use-rail-count': { bad: { label: 'Main', count: 9 }, good: { label: 'Main', count: 5 } },
  'use-tooltip-length': { bad: { label: 'Press this button to save every change you made on this screen' }, good: { label: 'Save' } },
  'use-breadcrumb-trail': { bad: { last: 'Plan', lastPress: 1, missingPress: 0 }, good: { last: 'Plan', lastPress: 0, missingPress: 0 } },
  'use-pagination': { bad: { label: 'Members', page: 1, count: 1 }, good: { label: 'Members', page: 2, count: 9 } },
  'use-button-group': { bad: { label: 'Set', count: 5, duplicates: 0 }, good: { label: 'Set', count: 2, duplicates: 0 } },
  'use-combobox-few': { bad: { label: 'Room', count: 4 }, good: { label: 'Exercise', count: 120 } },
  'use-top-title': { bad: { title: 'Your weekly training overview' }, good: { title: 'Week' } },
  'use-command-emoji': { bad: { emoji: 2 }, good: { emoji: 0 } },
  'use-section-title': { bad: { title: 'These are your classes.' }, good: { title: 'Upcoming classes' } },
  'use-snackbar-message': { bad: { message: 'Success!' }, good: { message: 'Booked Vinyasa 60, 18:30' } },
  'use-ring-label': { bad: { label: '' }, good: { label: '70%' } },
};

const sources = (dir: string): string[] =>
  readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? sources(p) : /\.tsx?$/.test(n) ? [readFileSync(p, 'utf8')] : [];
  });

describe('usage rules (runtime checks of how components are used)', () => {
  it('each one catches the misuse and passes the right use', () => {
    expect(Object.keys(CASES).sort()).toEqual(Object.keys(USAGE_RULES).sort());
    for (const [id, c] of Object.entries(CASES) as [UsageRuleId, (typeof CASES)[UsageRuleId]][]) {
      const check = USAGE_RULES[id].check;
      expect(check(c.bad, null), `${id} bad`).toBeTruthy();
      expect(check(c.good, null), `${id} good`).toBeNull();
    }
  });

  it('are in the rulebook, run in the React tree, and automate a researched guideline', () => {
    const named = new Set(Object.values(COMPONENT_GUIDANCE).flatMap((g) => g.rules.map((r) => r.checkedBy)));
    for (const id of Object.keys(USAGE_RULES)) {
      expect(RULEBOOK[id]?.where, id).toContain('tree');
      expect(named.has(id), `${id} is named by a guideline`).toBe(true);
    }
  });

  it('are reported by their components', () => {
    const code = sources(join(__dirname, '..', 'src', 'archetypes')).join('\n');
    for (const component of Object.keys(USAGE_RULES_OF)) expect(code, component).toContain(`useUsageReport('${component}'`);
  });

  it('reach the console on native (no DOM), once per problem', async () => {
    const said: string[] = [];
    const registry = createDesignRegistry({ warn: (m) => said.push(m), error: (m) => said.push(m), delay: 0 });
    registry.report('use-carousel-count', 'a', { label: 'Coaches', count: 9 });
    registry.report('use-carousel-count', 'b', { label: 'Plans', count: 3 });
    await new Promise((r) => setTimeout(r, 10));
    expect(said).toHaveLength(1);
    expect(said[0]).toContain('[use-carousel-count]');
    expect(said[0]).toContain("'Coaches' has 9 pages");
  });
});
