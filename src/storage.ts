import type { Task } from './tasks.ts';

export const STORAGE_KEY = 'pocket-tasks:v1';

/** Returns localStorage, or null when it is unavailable or blocked. */
export function defaultStorage(): Storage | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

function isTask(value: unknown): value is Task {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.id === 'string' &&
    typeof v.title === 'string' &&
    typeof v.completed === 'boolean' &&
    typeof v.createdAt === 'number'
  );
}

/** Loads saved tasks, dropping anything malformed. Never throws. */
export function loadTasks(storage: Storage | null = defaultStorage()): Task[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isTask) : [];
  } catch {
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
