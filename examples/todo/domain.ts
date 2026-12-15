import { sitemapOf, type DomainModel } from '../../src/engine/model';

/**
 * The todo app as the engine reads it: tasks, lists and the week's numbers,
 * and what people do with them. The tab bar is the sitemap's top-level pages
 * (nav.tsx); the reducer that changes the tasks is in model.ts.
 */
export const todoModel: DomainModel = {
  home: { id: 'today', label: 'Today' },
  objects: [
    { id: 'task', label: 'Task', plural: 'Upcoming', collection: 'upcoming', fields: [{ id: 'title', kind: 'text' }, { id: 'due', kind: 'date' }, { id: 'done', kind: 'status' }] },
    { id: 'list', label: 'List', plural: 'Lists', collection: 'lists', fields: [{ id: 'name', kind: 'text' }] },
    { id: 'week', label: 'Week', plural: 'Stats', collection: 'stats', fields: [{ id: 'done', kind: 'number' }] },
    { id: 'look', label: 'Look' },
  ],
  tasks: [
    { id: 'upcoming', label: 'See what is coming up', object: 'task', verb: 'browse', frequency: 'daily', importance: 'core' },
    { id: 'add-task', label: 'Add a task', object: 'task', verb: 'create', frequency: 'daily', importance: 'critical' },
    { id: 'see-task', label: 'Open a task', object: 'task', verb: 'view', frequency: 'daily', importance: 'core' },
    { id: 'lists', label: 'Sort tasks into lists', object: 'list', verb: 'browse', frequency: 'weekly', importance: 'core' },
    { id: 'see-list', label: 'Open a list', object: 'list', verb: 'view', frequency: 'weekly', importance: 'core' },
    { id: 'stats', label: 'See how the week went', object: 'week', verb: 'browse', frequency: 'weekly', importance: 'secondary' },
    { id: 'brand', label: 'Make it yours', object: 'look', verb: 'manage', frequency: 'rare', importance: 'secondary' },
  ],
  account: { id: 'settings', label: 'You' },
};

/** The tab bar: the engine's top-level pages, most important first. */
export const TODO_SECTIONS = sitemapOf(todoModel).pages.filter((p) => p.parent === null);
