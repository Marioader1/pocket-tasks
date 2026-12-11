import { dedupeTasks, isTask, type Task } from './tasks.ts';

/**
 * Where tasks live in localStorage. The format behind this key is a JSON array
 * of tasks and is a compatibility promise: see docs/data-format.md.
 */
export const STORAGE_KEY = 'pocket-tasks:v1';

/** Prefix for copies of saved data that could not be read. They are never deleted by the app. */
export const UNREADABLE_PREFIX = 'pocket-tasks:v1:unreadable:';

/** Returns localStorage, or null when it is unavailable or blocked. */
export function defaultStorage(): Storage | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

function hash(text: string): string {
  let h = 5381;
  for (let i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}

/**
 * Keeps an untouched copy of saved data before anything can overwrite it.
 * Identical data is only copied once.
 */
function setAside(storage: Storage, raw: string): void {
  try {
    const key = UNREADABLE_PREFIX + hash(raw);
    if (storage.getItem(key) === null) storage.setItem(key, raw);
    console.warn(`Pocket Tasks: some saved data could not be read. An untouched copy is kept in localStorage under "${key}".`);
  } catch {
    // Storage is full or blocked: nothing more we can do safely.
  }
}

/**
 * Loads saved tasks. Never throws. If any of the saved data cannot be read,
 * an untouched copy is set aside first, so the next save cannot destroy it.
 */
export function loadTasks(storage: Storage | null = defaultStorage()): Task[] {
  if (!storage) return [];
  let raw: string | null;
  try {
    raw = storage.getItem(STORAGE_KEY);
  } catch {
    return [];
  }
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      setAside(storage, raw);
      return [];
    }
    const tasks = parsed.filter(isTask);
    if (tasks.length !== parsed.length) setAside(storage, raw);
    return [...dedupeTasks(tasks)];
  } catch {
    setAside(storage, raw);
    return [];
  }
}

/** Saves tasks. Returns false if storage is unavailable or full. Never throws. */
export function saveTasks(tasks: readonly Task[], storage: Storage | null = defaultStorage()): boolean {
  if (!storage) return false;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    return true;
  } catch {
    return false;
  }
}
