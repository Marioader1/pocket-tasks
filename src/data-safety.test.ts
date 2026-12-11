/**
 * Tests for the promises in the README: saved data is never silently destroyed,
 * deletions can be undone, and backups round-trip.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BackupError, backupFileName, createBackup, parseBackup } from './backup.ts';
import { STORAGE_KEY, UNREADABLE_PREFIX, loadTasks, saveTasks } from './storage.ts';
import {
  dedupeTasks,
  findRemoved,
  isTask,
  mergeTasks,
  restoreTasks,
  toggleTask,
  type Task,
} from './tasks.ts';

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
    return this.data.get(key) ?? null;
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
  keys(): string[] {
    return [...this.data.keys()];
  }
}

const task = (id: string, completed = false): Task => ({ id, title: `Task ${id}`, completed, createdAt: 1 });
const a = task('a');
const b = task('b', true);
const c = task('c');
const d = task('d', true);

afterEach(() => {
  vi.restoreAllMocks();
});

describe('isTask', () => {
  it('accepts valid tasks, including ones with extra fields', () => {
    expect(isTask(a)).toBe(true);
    expect(isTask({ ...a, dueDate: '2027-01-01' })).toBe(true);
  });

  it('rejects malformed values', () => {
    for (const bad of [null, 1, 'x', [], {}, { ...a, id: '' }, { ...a, createdAt: Number.NaN }, { ...a, completed: 'no' }]) {
      expect(isTask(bad)).toBe(false);
    }
  });
});

describe('dedupeTasks', () => {
  it('keeps the first task for each id', () => {
    const copy = { ...a, title: 'Copy' };
    expect(dedupeTasks([a, b, copy])).toEqual([a, b]);
  });

  it('returns the same array when there are no duplicates', () => {
    const list = [a, b];
    expect(dedupeTasks(list)).toBe(list);
  });
});

describe('findRemoved / restoreTasks (undo)', () => {
  it('restores a deleted task to its old position', () => {
    const before = [a, b, c];
    const after = [a, c];
    const removed = findRemoved(before, after);
    expect(removed).toEqual([{ task: b, index: 1 }]);
    expect(restoreTasks(after, removed)).toEqual(before);
  });

  it('restores several removed tasks (clear completed) in order', () => {
    const before = [a, b, c, d];
    const after = [a, c];
    expect(restoreTasks(after, findRemoved(before, after))).toEqual(before);
  });

  it('keeps changes made after the deletion', () => {
    const before = [a, b, c];
    const removed = findRemoved(before, [a, c]);
    const later = toggleTask([a, c, task('e')], 'c');
    const restored = restoreTasks(later, removed);
    expect(restored.map((t) => t.id)).toEqual(['a', 'b', 'c', 'e']);
    expect(restored.find((t) => t.id === 'c')?.completed).toBe(true);
  });

  it('does not duplicate a task that already came back', () => {
    const removed = findRemoved([a, b], [a]);
    const list = [a, b];
    expect(restoreTasks(list, removed)).toBe(list);
  });
});

describe('mergeTasks (import)', () => {
  it('adds only new tasks and never overwrites existing ones', () => {
    const local = [{ ...a, title: 'Local edit' }, b];
    const result = mergeTasks(local, [a, c, c]);
    expect(result.added).toBe(1);
    expect(result.tasks).toEqual([...local, c]);
  });

  it('returns the same array when nothing is new', () => {
    const local = [a, b];
    expect(mergeTasks(local, [b, a])).toEqual({ tasks: local, added: 0 });
  });
});

describe('loadTasks never lets saved data be destroyed', () => {
  it('sets aside unreadable JSON before it can be overwritten', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const storage = new MemoryStorage();
    storage.setItem(STORAGE_KEY, '[{"id":"a", broken');
    expect(loadTasks(storage)).toEqual([]);
    saveTasks([c], storage);
    const backups = storage.keys().filter((k) => k.startsWith(UNREADABLE_PREFIX));
    expect(backups).toHaveLength(1);
    expect(storage.getItem(backups[0])).toBe('[{"id":"a", broken');
  });

  it('sets aside the original when some entries are malformed', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const storage = new MemoryStorage();
    const raw = JSON.stringify([a, { id: 7 }]);
    storage.setItem(STORAGE_KEY, raw);
    expect(loadTasks(storage)).toEqual([a]);
    const backup = storage.keys().find((k) => k.startsWith(UNREADABLE_PREFIX));
    expect(backup && storage.getItem(backup)).toBe(raw);
  });

  it('only keeps one copy of the same unreadable data', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const storage = new MemoryStorage();
    storage.setItem(STORAGE_KEY, '{"not":"a list"}');
    loadTasks(storage);
    loadTasks(storage);
    expect(storage.keys().filter((k) => k.startsWith(UNREADABLE_PREFIX))).toHaveLength(1);
  });

  it('does not create copies for healthy data', () => {
    const storage = new MemoryStorage();
    saveTasks([a, b], storage);
    loadTasks(storage);
    expect(storage.keys()).toEqual([STORAGE_KEY]);
  });

  it('drops duplicate ids', () => {
    const storage = new MemoryStorage();
    storage.setItem(STORAGE_KEY, JSON.stringify([a, { ...a, title: 'dupe' }]));
    expect(loadTasks(storage)).toEqual([a]);
  });

  it('keeps fields written by newer versions (forward compatible)', () => {
    const storage = new MemoryStorage();
    storage.setItem(STORAGE_KEY, JSON.stringify([{ ...a, dueDate: '2027-01-01' }]));
    const updated = toggleTask(loadTasks(storage), 'a');
    saveTasks(updated, storage);
    expect(JSON.parse(storage.getItem(STORAGE_KEY) ?? '')[0]).toMatchObject({ dueDate: '2027-01-01', completed: true });
  });
});

describe('backups', () => {
  it('round-trips through export and import', () => {
    const text = createBackup([a, b], new Date('2026-12-11T10:00:00Z'));
    const data = JSON.parse(text);
    expect(data).toMatchObject({ app: 'pocket-tasks', format: 1, exportedAt: '2026-12-11T10:00:00.000Z' });
    expect(parseBackup(text)).toEqual([a, b]);
  });

  it('accepts a bare array of tasks', () => {
    expect(parseBackup(JSON.stringify([a]))).toEqual([a]);
  });

  it('cleans titles, skips malformed tasks and removes duplicates', () => {
    const text = JSON.stringify({ tasks: [{ ...a, title: '  spaced   out ' }, { id: 1 }, a, { ...c, title: '   ' }] });
    expect(parseBackup(text)).toEqual([{ ...a, title: 'spaced out' }]);
  });

  it('accepts an empty backup', () => {
    expect(parseBackup(createBackup([]))).toEqual([]);
  });

  it.each([
    ['not json', 'hello'],
    ['wrong shape', '{"items":[]}'],
    ['a number', '42'],
    ['no valid tasks', '[{"id":1}]'],
  ])('rejects %s with a readable message', (_label, text) => {
    expect(() => parseBackup(text)).toThrow(BackupError);
  });

  it('names files by date', () => {
    expect(backupFileName(new Date(2026, 0, 5))).toBe('pocket-tasks-backup-2026-01-05.json');
  });
});
