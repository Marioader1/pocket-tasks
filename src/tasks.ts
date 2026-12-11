/**
 * Pure, immutable task logic. Every function returns a new array and never
 * mutates its input, which keeps the UI code simple and the logic easy to test.
 */

export interface Task {
  id: string;
  title: string;
  completed: boolean;
  createdAt: number;
}

export type Filter = 'all' | 'active' | 'completed';

export const MAX_TITLE_LENGTH = 500;

export function newId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  // Fallback for insecure contexts (e.g. plain http on a LAN IP).
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function normalizeTitle(title: string): string {
  return title.trim().replace(/\s+/g, ' ').slice(0, MAX_TITLE_LENGTH);
}

/** Adds a task. Returns the same array if the title is blank. */
export function addTask(
  tasks: readonly Task[],
  title: string,
  id: string = newId(),
  now: number = Date.now(),
): readonly Task[] {
  const clean = normalizeTitle(title);
  if (!clean) return tasks;
  return [...tasks, { id, title: clean, completed: false, createdAt: now }];
}

export function toggleTask(tasks: readonly Task[], id: string): readonly Task[] {
  return tasks.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t));
}

export function toggleAll(tasks: readonly Task[], completed: boolean): readonly Task[] {
  return tasks.map((t) => (t.completed === completed ? t : { ...t, completed }));
}

/** Renames a task. A blank title deletes it. */
export function renameTask(tasks: readonly Task[], id: string, title: string): readonly Task[] {
  const clean = normalizeTitle(title);
  if (!clean) return removeTask(tasks, id);
  return tasks.map((t) => (t.id === id ? { ...t, title: clean } : t));
}

export function removeTask(tasks: readonly Task[], id: string): readonly Task[] {
  return tasks.filter((t) => t.id !== id);
}

export function clearCompleted(tasks: readonly Task[]): readonly Task[] {
  return tasks.filter((t) => !t.completed);
}

export function filterTasks(tasks: readonly Task[], filter: Filter): readonly Task[] {
  switch (filter) {
    case 'active':
      return tasks.filter((t) => !t.completed);
    case 'completed':
      return tasks.filter((t) => t.completed);
    default:
      return tasks;
  }
}

export function countActive(tasks: readonly Task[]): number {
  return tasks.reduce((n, t) => (t.completed ? n : n + 1), 0);
}

/** Maps a URL hash such as "#/active" to a filter. Unknown values mean "all". */
export function parseFilter(hash: string): Filter {
  const value = hash.replace(/^#\/?/, '');
  return value === 'active' || value === 'completed' ? value : 'all';
}
