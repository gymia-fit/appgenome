// @vitest-environment happy-dom
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { TodoApp } from '../examples/todo/App';
import { friendlyErrors, SAMPLES } from '../examples/todo/brands';
import { dayFrom, reducer, search, streak } from '../examples/todo/model';
import { seedState } from '../examples/todo/seed';
import { parseDesignBrandJson } from '../src/ui';
import { mount, settle } from './render';

// Tell React this is a test renderer, so act() flushes without warnings.
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/** The todo example: a consumer of the public API, driven like a person would. */

// Matched by hand: happy-dom's selector engine trips over quotes inside attribute values.
const byLabel = (label: string): HTMLElement | null =>
  (Array.from(document.body.querySelectorAll('[aria-label]')).find((n) => n.getAttribute('aria-label') === label) as HTMLElement | undefined) ?? null;
const must = (label: string): HTMLElement => {
  const n = byLabel(label);
  if (!n) throw new Error(`nothing labelled "${label}" on screen; labels: ${Array.from(document.body.querySelectorAll('[aria-label]')).map((x) => x.getAttribute('aria-label')).join(' | ')}`);
  return n;
};
const press = async (label: string) => {
  await act(async () => must(label).click());
  await settle();
};
const type = async (label: string, text: string) => {
  const input = must(label) as HTMLInputElement;
  const proto = input instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  await act(async () => {
    Object.getOwnPropertyDescriptor(proto, 'value')?.set?.call(input, text);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await settle();
};
/** Controls a screen reader cannot name, or stateful ones without their state (as in a11y.test.tsx). */
const a11yProblems = (): string[] => {
  const INTERACTIVE = ['button', 'link', 'switch', 'checkbox', 'radio', 'tab', 'slider'];
  const STATE: Record<string, string> = { switch: 'aria-checked', checkbox: 'aria-checked', radio: 'aria-checked', tab: 'aria-selected', slider: 'aria-valuenow' };
  const out: string[] = [];
  for (const n of Array.from(document.body.querySelectorAll('[role]'))) {
    const role = n.getAttribute('role')!;
    const name = (n.getAttribute('aria-label') ?? n.textContent ?? '').trim();
    if (INTERACTIVE.includes(role) && !name) out.push(`${role} without a name: ${n.outerHTML.slice(0, 100)}`);
    const state = STATE[role];
    if (state && !n.hasAttribute(state)) out.push(`${role} "${name}" without ${state}`);
    if (role === 'img' && !n.getAttribute('aria-label')) out.push(`image without a label: ${n.outerHTML.slice(0, 100)}`);
  }
  return out;
};
const text = () => document.body.textContent ?? '';

beforeEach(() => window.localStorage.clear());
afterEach(() => {
  document.body.innerHTML = '';
});

describe('todo example: data', () => {
  it('every sample brand passes parseDesignBrandJson', () => {
    for (const s of SAMPLES) expect(parseDesignBrandJson(s.text).ok, s.id).toBe(true);
  });

  it('brand errors read as plain words', () => {
    const r = parseDesignBrandJson('{"name":"X","primary":"blue","vector":{}}');
    expect(r.ok).toBe(false);
    const words = friendlyErrors(r.ok ? [] : r.errors);
    expect(words.some((w) => w.startsWith('The main colour'))).toBe(true);
    expect(words.every((w) => !w.includes('vector.'))).toBe(true);
    expect(friendlyErrors(['Not valid JSON: Unexpected token'])[0]).toMatch(/first \{/);
  });

  it('completing, searching and the streak follow the seed', () => {
    const s = seedState();
    const open = s.tasks.find((t) => !t.done)!;
    const after = reducer(s, { type: 'toggle', id: open.id });
    expect(after.tasks.find((t) => t.id === open.id)?.doneOn).toBe(dayFrom(0));
    expect(search(s.tasks, '#travel').length).toBe(2);
    expect(streak(s)).toBeGreaterThan(0);
  });

  it('no hardcoded design values in the example', async () => {
    const { literalsIn } = await import('../src/rules/static');
    const files = (dir: string): string[] =>
      readdirSync(dir).flatMap((n) => {
        const p = join(dir, n);
        return statSync(p).isDirectory() ? files(p) : /\.tsx?$/.test(p) ? [p] : [];
      });
    const found = files('examples/todo').flatMap((f) => literalsIn(readFileSync(f, 'utf8')).map((l) => `${f}  ${l}`));
    expect(found).toEqual([]);
  });
});

describe('todo example: a person using it', () => {
  /** Drops an image file on the drop zone, as a browser would. */
  const drop = async (fileName: string) => {
    const file = new File(['logo'], fileName, { type: 'image/png' });
    const event = new Event('drop', { bubbles: true, cancelable: true });
    Object.defineProperty(event, 'dataTransfer', { value: { files: [file] } });
    await act(async () => {
      must('Drop your logo here').dispatchEvent(event);
    });
    await settle();
  };

  it('dropping a logo restyles the app from its colours at once', async () => {
    // Canvas is not real in happy-dom: the logo's colours come from a fake reader.
    const reads: string[] = [];
    const readPalette = async (uri: string) => {
      reads.push(uri);
      return { primary: '#1e5adc', secondary: '#2a9d5c', scheme: 'light' as const };
    };
    const { root } = await mount(<TodoApp readPalette={readPalette} />);
    await drop('harbour-tasks.png');
    expect(reads).toHaveLength(1);
    expect(text()).toContain('Colours from your logo');
    expect(byLabel('Main #1e5adc')).toBeTruthy();
    expect(byLabel('Second #2a9d5c')).toBeTruthy();
    // Applied straight away, named after the file.
    const saved = () => JSON.parse(window.localStorage.getItem('todo-demo.brand') ?? 'null') as { name: string; primary: string } | null;
    expect(saved()).toMatchObject({ name: 'Harbour Tasks', primary: '#1e5adc' });
    expect((must('App name') as HTMLInputElement).value).toBe('Harbour Tasks');
    await type('App name', 'Harbour');
    expect(saved()?.name).toBe('Harbour');
    // Claude is optional; the one primary keeps these colours and finishes.
    expect(byLabel('Fine-tune with Claude')).toBeTruthy();
    await press('Use these colours');
    expect(text()).toContain('Your look is on');
    expect(a11yProblems()).toEqual([]);
    root.unmount();
  });

  it('a logo with no readable colours says so and keeps the plain look', async () => {
    const readPalette = () => Promise.reject(new Error('This image has no visible pixels. Try a logo that is not fully transparent.'));
    const { root } = await mount(<TodoApp readPalette={readPalette} />);
    await drop('blank.png');
    expect(text()).toContain('No colours from this file');
    expect(text()).toContain('no visible pixels');
    expect(window.localStorage.getItem('todo-demo.brand')).toBeNull();
    expect(byLabel('Next')).toBeTruthy();
    root.unmount();
  });

  it('applies a sample brand, adds a task, completes it and opens it', async () => {
    const { root } = await mount(<TodoApp />);

    // First run: Make it yours, three steps.
    expect(text()).toContain('Make it yours');
    await press('Next');
    expect(text()).toContain('Get your brand');
    expect(byLabel('Copy the prompt')).toBeTruthy();
    await press('I have the reply');
    expect(text()).toContain('Paste the reply');

    // A bad paste explains itself; a sample brand restyles the app.
    await type("Claude's reply", '{"name": "Oops"');
    expect(text()).toContain('This does not look like the reply yet');
    await press('Use the calm sample');
    expect(text()).toContain('Still Water');
    expect(text()).toContain('Your look is on');
    expect(window.localStorage.getItem('todo-demo.brand')).toContain('Still Water');
    expect(a11yProblems()).toEqual([]);

    // Quick add from the floating button.
    await press('New task');
    await type('What needs doing?', 'Buy stamps');
    await press('Add task');
    expect(text()).toContain('Buy stamps');
    expect(text()).toContain('Added to Inbox');

    // Complete it: the mark fills, then it moves to Done today, with Undo.
    await press('Complete Buy stamps');
    await settle(800);
    expect(byLabel('Reopen Buy stamps')).toBeTruthy();
    expect(text()).toContain('Nice, that is done');
    await press('Undo');
    expect(byLabel('Complete Buy stamps')).toBeTruthy();

    // Open its own screen.
    await press('Buy stamps');
    expect((must('Task') as HTMLInputElement).value).toBe('Buy stamps');
    expect(byLabel('Mark as done')).toBeTruthy();
    expect(a11yProblems()).toEqual([]);
    await press('Back');
    expect(text()).toContain('Done today');

    // Lists: search by tag, then a list with its filter and sort.
    await press('Lists');
    await type('Search tasks', '#travel');
    expect(text()).toContain('Book flights to Lisbon');
    await type('Search tasks', '');
    await press('Work');
    expect(text()).toContain('Sort by');
    expect(text()).toContain('Send the invoice to Mara');
    expect(a11yProblems()).toEqual([]);
    await press('Back');

    // Tabs: stats and settings render.
    await press('Stats');
    expect(text()).toContain('Streak');
    await press('You');
    expect(text()).toContain('Change the look');
    expect(a11yProblems()).toEqual([]);

    root.unmount();
  });
});
