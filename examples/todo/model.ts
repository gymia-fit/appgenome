/**
 * The todo app's data and rules: plain TypeScript, no UI. Dates are local
 * calendar days as "YYYY-MM-DD" strings so "today" never shifts with time zones.
 */

export type Priority = 'none' | 'low' | 'medium' | 'high';

/** A list's colour is a role the brand fills in, never a colour of its own. */
export type ListColor = 'accent' | 'series1' | 'series2' | 'success' | 'danger' | 'muted';
export type ListIcon = 'inbox' | 'list' | 'home' | 'work' | 'cart' | 'heart' | 'book' | 'star' | 'plane';

export type Subtask = { id: string; title: string; done: boolean };

export type Task = {
  id: string;
  title: string;
  notes: string;
  listId: string;
  /** Local day, or null for "someday". */
  due: string | null;
  priority: Priority;
  tags: string[];
  subtasks: Subtask[];
  done: boolean;
  /** Local day it was finished on. */
  doneOn: string | null;
  createdAt: number;
};

export type TodoList = { id: string; name: string; color: ListColor; icon: ListIcon };

export type Settings = {
  reminders: boolean;
  remindAt: 'morning' | 'midday' | 'evening';
  defaultList: string;
  dailyGoal: number;
  showDone: boolean;
};

export type TodoState = { lists: TodoList[]; tasks: Task[]; settings: Settings };

export const INBOX = 'inbox';

export const PRIORITIES: readonly { value: Priority; label: string }[] = [
  { value: 'none', label: 'None' },
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
];
const PRIORITY_RANK: Record<Priority, number> = { high: 0, medium: 1, low: 2, none: 3 };

export const LIST_COLORS: readonly ListColor[] = ['accent', 'series1', 'series2', 'success', 'danger', 'muted'];
export const LIST_ICONS: readonly ListIcon[] = ['list', 'home', 'work', 'cart', 'heart', 'book', 'star', 'plane'];

/* ------------------------------- Dates ------------------------------- */

const DAY_MS = 86_400_000;

export const isoDay = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** A local day `n` days from `from` (default today). */
export const dayFrom = (n: number, from: Date = new Date()): string => isoDay(new Date(from.getFullYear(), from.getMonth(), from.getDate() + n));

export const dateOf = (iso: string): Date => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y ?? 1970, (m ?? 1) - 1, d ?? 1);
};

export const daysBetween = (a: string, b: string): number => Math.round((dateOf(b).getTime() - dateOf(a).getTime()) / DAY_MS);

/** "Today", "Tomorrow", "Yesterday", a weekday this week, or "Mon 14 Dec". */
export const dueLabel = (due: string, today: string = dayFrom(0)): string => {
  const n = daysBetween(today, due);
  if (n === 0) return 'Today';
  if (n === 1) return 'Tomorrow';
  if (n === -1) return 'Yesterday';
  const d = dateOf(due);
  if (n > 1 && n < 7) return d.toLocaleDateString('en', { weekday: 'long' });
  return d.toLocaleDateString('en', { weekday: 'short', day: 'numeric', month: 'short' });
};

export const greeting = (hour: number = new Date().getHours()): string =>
  hour < 5 ? 'Still up?' : hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

/* ------------------------------ Selectors ----------------------------- */

export const isOverdue = (t: Task, today: string = dayFrom(0)): boolean => !t.done && t.due !== null && t.due < today;

export const tasksDueToday = (s: TodoState, today: string = dayFrom(0)): Task[] => s.tasks.filter((t) => !t.done && t.due === today);
export const overdue = (s: TodoState, today: string = dayFrom(0)): Task[] => s.tasks.filter((t) => isOverdue(t, today));
export const doneOn = (s: TodoState, day: string): Task[] => s.tasks.filter((t) => t.done && t.doneOn === day);

export type Filter = 'all' | 'active' | 'done';
export type Sort = 'due' | 'priority' | 'name' | 'newest';

export const FILTERS: readonly { value: Filter; label: string }[] = [
  { value: 'active', label: 'To do' },
  { value: 'done', label: 'Done' },
  { value: 'all', label: 'All' },
];
export const SORTS: readonly { value: Sort; label: string }[] = [
  { value: 'due', label: 'Due date' },
  { value: 'priority', label: 'Priority' },
  { value: 'name', label: 'A to Z' },
  { value: 'newest', label: 'Newest' },
];

export const applyFilter = (tasks: readonly Task[], f: Filter): Task[] => tasks.filter((t) => (f === 'all' ? true : f === 'done' ? t.done : !t.done));

export const sortTasks = (tasks: readonly Task[], s: Sort): Task[] => {
  const out = [...tasks];
  const byDue = (a: Task, b: Task) => (a.due ?? '9999') .localeCompare(b.due ?? '9999');
  if (s === 'due') out.sort((a, b) => byDue(a, b) || PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]);
  if (s === 'priority') out.sort((a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] || byDue(a, b));
  if (s === 'name') out.sort((a, b) => a.title.localeCompare(b.title));
  if (s === 'newest') out.sort((a, b) => b.createdAt - a.createdAt);
  return out;
};

/** Title, notes, tags and steps; "#tag" looks for that tag only. */
export const search = (tasks: readonly Task[], query: string): Task[] => {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  if (q.startsWith('#')) return tasks.filter((t) => t.tags.some((g) => g.toLowerCase() === q.slice(1)));
  return tasks.filter(
    (t) => t.title.toLowerCase().includes(q) || t.notes.toLowerCase().includes(q) || t.tags.some((g) => g.toLowerCase().includes(q)) || t.subtasks.some((st) => st.title.toLowerCase().includes(q)),
  );
};

export const allTags = (s: TodoState): string[] => [...new Set(s.tasks.flatMap((t) => t.tags))].sort();

/** Days in a row, ending today (or yesterday, so a streak is not lost before you start today), with at least one task done. */
export const streak = (s: TodoState, today: string = dayFrom(0)): number => {
  const days = new Set(s.tasks.filter((t) => t.done && t.doneOn).map((t) => t.doneOn));
  let n = 0;
  let cursor = days.has(today) ? 0 : -1;
  while (days.has(dayFrom(cursor, dateOf(today)))) {
    n += 1;
    cursor -= 1;
  }
  return n;
};

/** Tasks finished on each of the last `days` days, oldest first. */
export const doneSeries = (s: TodoState, days: number, today: string = dayFrom(0)): number[] =>
  Array.from({ length: days }, (_, i) => doneOn(s, dayFrom(i - days + 1, dateOf(today))).length);

/* ------------------------------- Updates ------------------------------ */

let counter = 0;
export const newId = (prefix: string): string => {
  counter += 1;
  return `${prefix}-${Date.now().toString(36)}-${counter}`;
};

export type Action =
  | { type: 'add'; task: Task }
  | { type: 'update'; id: string; patch: Partial<Omit<Task, 'id'>> }
  | { type: 'toggle'; id: string; today?: string }
  | { type: 'remove'; id: string }
  | { type: 'restore'; task: Task; index: number }
  | { type: 'addList'; list: TodoList }
  | { type: 'removeList'; id: string }
  | { type: 'settings'; patch: Partial<Settings> }
  | { type: 'replace'; state: TodoState };

export const reducer = (s: TodoState, a: Action): TodoState => {
  switch (a.type) {
    case 'add':
      return { ...s, tasks: [a.task, ...s.tasks] };
    case 'update':
      return { ...s, tasks: s.tasks.map((t) => (t.id === a.id ? { ...t, ...a.patch } : t)) };
    case 'toggle':
      return {
        ...s,
        tasks: s.tasks.map((t) => (t.id === a.id ? { ...t, done: !t.done, doneOn: t.done ? null : a.today ?? dayFrom(0) } : t)),
      };
    case 'remove':
      return { ...s, tasks: s.tasks.filter((t) => t.id !== a.id) };
    case 'restore': {
      const tasks = [...s.tasks];
      tasks.splice(Math.min(a.index, tasks.length), 0, a.task);
      return { ...s, tasks };
    }
    case 'addList':
      return { ...s, lists: [...s.lists, a.list] };
    case 'removeList':
      return {
        ...s,
        lists: s.lists.filter((l) => l.id !== a.id),
        // A list's tasks are not lost: they go back to the Inbox.
        tasks: s.tasks.map((t) => (t.listId === a.id ? { ...t, listId: INBOX } : t)),
        settings: s.settings.defaultList === a.id ? { ...s.settings, defaultList: INBOX } : s.settings,
      };
    case 'settings':
      return { ...s, settings: { ...s.settings, ...a.patch } };
    case 'replace':
      return a.state;
  }
};

export const makeTask = (fields: Partial<Task> & { title: string }): Task => ({
  id: newId('t'),
  notes: '',
  listId: INBOX,
  due: null,
  priority: 'none',
  tags: [],
  subtasks: [],
  done: false,
  doneOn: null,
  createdAt: Date.now(),
  ...fields,
});

/** Checks state read back from storage; anything odd falls back to the seed. */
export const isTodoState = (v: unknown): v is TodoState => {
  if (!v || typeof v !== 'object') return false;
  const s = v as Partial<TodoState>;
  return Array.isArray(s.lists) && Array.isArray(s.tasks) && !!s.settings && typeof s.settings === 'object' && s.lists.some((l) => l.id === INBOX);
};
