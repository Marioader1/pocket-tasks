import { describe, expect, it } from 'vitest';
import { STORAGE_KEY, loadTasks, saveTasks } from './storage.ts';
import type { Task } from './tasks.ts';

/** Minimal in-memory implementation of the DOM Storage interface. */
class MemoryStorage implements Storage {
  private data = new Map<string, string>();
  [name: string]: unknown;

  get length(): number {
    return this.data.size;
  }
  clear(): void {
    this.data.clear();
  }
  getItem(key: string): string | null {
    return this.data.has(key) ? (this.data.get(key) as string) : null;
  }
  key(index: number): string | null {
    return [...this.data.keys()][index] ?? null;
  }
  removeItem(key: string): void {
    this.data.delete(key);
  }
  setItem(key: string, value: string): void {
    this.data.set(key, String(value));
  }
}

const tasks: Task[] = [
  { id: 'a', title: 'First', completed: false, createdAt: 1 },
  { id: 'b', title: 'Second', completed: true, createdAt: 2 },
];

describe('saveTasks / loadTasks', () => {
  it('round-trips tasks', () => {
    const storage = new MemoryStorage();
    expect(saveTasks(tasks, storage)).toBe(true);
    expect(loadTasks(storage)).toEqual(tasks);
  });

  it('writes JSON under STORAGE_KEY', () => {
    const storage = new MemoryStorage();
    saveTasks(tasks, storage);
    expect(storage.length).toBe(1);
    expect(storage.key(0)).toBe(STORAGE_KEY);
    expect(JSON.parse(storage.getItem(STORAGE_KEY) as string)).toEqual(tasks);
  });

  it('reads from STORAGE_KEY', () => {
    const storage = new MemoryStorage();
    storage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    storage.setItem('some-other-key', JSON.stringify([{ id: 'z', title: 'Z', completed: false, createdAt: 0 }]));
    expect(loadTasks(storage)).toEqual(tasks);
  });

  it('returns [] when nothing is saved', () => {
    expect(loadTasks(new MemoryStorage())).toEqual([]);
  });

  it('returns [] for invalid JSON', () => {
    const storage = new MemoryStorage();
    storage.setItem(STORAGE_KEY, '{not json');
    expect(loadTasks(storage)).toEqual([]);
  });

  it.each([['{"id":"a"}'], ['"text"'], ['42'], ['null'], ['true']])(
    'returns [] for non-array JSON %s',
    (raw) => {
      const storage = new MemoryStorage();
      storage.setItem(STORAGE_KEY, raw);
      expect(loadTasks(storage)).toEqual([]);
    },
  );

  it('drops malformed entries and keeps valid ones', () => {
    const storage = new MemoryStorage();
    storage.setItem(
      STORAGE_KEY,
      JSON.stringify([
        tasks[0],
        null,
        42,
        'task',
        [],
        { id: 1, title: 'bad id', completed: false, createdAt: 1 },
        { id: 'x', title: 2, completed: false, createdAt: 1 },
        { id: 'y', title: 'bad completed', completed: 'yes', createdAt: 1 },
        { id: 'z', title: 'bad createdAt', completed: false, createdAt: '1' },
        { id: 'w', title: 'missing fields' },
        tasks[1],
      ]),
    );
    expect(loadTasks(storage)).toEqual(tasks);
  });

  it('handles null storage', () => {
    expect(loadTasks(null)).toEqual([]);
    expect(saveTasks(tasks, null)).toBe(false);
  });

  it('returns false when setItem throws (e.g. quota exceeded)', () => {
    const storage = new MemoryStorage();
    storage.setItem = () => {
      throw new Error('QuotaExceededError');
    };
    expect(saveTasks(tasks, storage)).toBe(false);
  });

  it('returns [] when getItem throws', () => {
    const storage = new MemoryStorage();
    storage.getItem = () => {
      throw new Error('SecurityError');
    };
    expect(loadTasks(storage)).toEqual([]);
  });
});
