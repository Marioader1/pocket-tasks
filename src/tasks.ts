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

/** True if a value has the shape of a saved task. Extra fields are allowed and kept. */
export function isTask(value: unknown): value is Task {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.id === 'string' &&
    v.id !== '' &&
    typeof v.title === 'string' &&
    typeof v.completed === 'boolean' &&
    typeof v.createdAt === 'number' &&
    Number.isFinite(v.createdAt)
  );
}

/** Drops later tasks that reuse an earlier task's id. */
export function dedupeTasks(tasks: readonly Task[]): readonly Task[] {
  const seen = new Set<string>();
  const out = tasks.filter((t) => (seen.has(t.id) ? false : (seen.add(t.id), true)));
  return out.length === tasks.length ? tasks : out;
}

export interface RemovedTask {
  task: Task;
  /** Position the task had before it was removed. */
  index: number;
}

/** Lists the tasks present in `before` but missing from `after`, with their old positions. */
export function findRemoved(before: readonly Task[], after: readonly Task[]): RemovedTask[] {
  const kept = new Set(after.map((t) => t.id));
  const removed: RemovedTask[] = [];
  before.forEach((task, index) => {
    if (!kept.has(task.id)) removed.push({ task, index });
  });
  return removed;
}

/** Puts removed tasks back at their old positions (undo). Tasks that already exist are skipped. */
export function restoreTasks(tasks: readonly Task[], removed: readonly RemovedTask[]): readonly Task[] {
  const present = new Set(tasks.map((t) => t.id));
  const next = [...tasks];
  for (const { task, index } of [...removed].sort((a, b) => a.index - b.index)) {
    if (present.has(task.id)) continue;
    next.splice(Math.min(index, next.length), 0, task);
    present.add(task.id);
  }
  return next.length === tasks.length ? tasks : next;
}

/** Adds incoming tasks whose ids are new. Existing tasks always win, so nothing is overwritten. */
export function mergeTasks(
  tasks: readonly Task[],
  incoming: readonly Task[],
): { tasks: readonly Task[]; added: number } {
  const present = new Set(tasks.map((t) => t.id));
  const fresh = dedupeTasks(incoming).filter((t) => !present.has(t.id));
  return fresh.length === 0 ? { tasks, added: 0 } : { tasks: [...tasks, ...fresh], added: fresh.length };
}
