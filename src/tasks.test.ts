import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  MAX_TITLE_LENGTH,
  addTask,
  clearCompleted,
  countActive,
  filterTasks,
  newId,
  normalizeTitle,
  parseFilter,
  removeTask,
  renameTask,
  toggleAll,
  toggleTask,
  type Task,
} from './tasks.ts';

const task = (id: string, completed = false, title = `Task ${id}`): Task => ({
  id,
  title,
  completed,
  createdAt: 1,
});

const sample = (): readonly Task[] => [task('a'), task('b', true), task('c')];

describe('normalizeTitle', () => {
  it('trims, collapses whitespace and truncates', () => {
    expect(normalizeTitle('  buy \n\t milk  ')).toBe('buy milk');
    expect(normalizeTitle('x'.repeat(MAX_TITLE_LENGTH + 10))).toHaveLength(MAX_TITLE_LENGTH);
    expect(normalizeTitle('   ')).toBe('');
  });
});

describe('addTask', () => {
  it('appends a new active task with the given id and timestamp', () => {
    const result = addTask([], 'Buy milk', 'id-1', 123);
    expect(result).toEqual([{ id: 'id-1', title: 'Buy milk', completed: false, createdAt: 123 }]);
  });

  it('trims and collapses whitespace in the title', () => {
    const [added] = addTask([], '   Buy    oat\n\tmilk  ', 'id-1', 1);
    expect(added.title).toBe('Buy oat milk');
  });

  it('truncates titles to MAX_TITLE_LENGTH', () => {
    const [added] = addTask([], 'a'.repeat(MAX_TITLE_LENGTH + 50), 'id-1', 1);
    expect(added.title).toHaveLength(MAX_TITLE_LENGTH);
  });

  it('returns the same array reference for blank titles', () => {
    const tasks = sample();
    expect(addTask(tasks, '')).toBe(tasks);
    expect(addTask(tasks, '   \n\t ')).toBe(tasks);
  });

  it('does not mutate the input array', () => {
    const tasks = sample();
    const snapshot = structuredClone(tasks);
    const result = addTask(tasks, 'New', 'id-new', 5);
    expect(tasks).toEqual(snapshot);
    expect(result).not.toBe(tasks);
    expect(result).toHaveLength(tasks.length + 1);
    expect(result.at(-1)?.id).toBe('id-new');
  });

  it('generates an id and timestamp by default', () => {
    const before = Date.now();
    const [added] = addTask([], 'Auto');
    expect(added.id).toEqual(expect.any(String));
    expect(added.id.length).toBeGreaterThan(0);
    expect(added.createdAt).toBeGreaterThanOrEqual(before);
    expect(added.createdAt).toBeLessThanOrEqual(Date.now());
  });
});

describe('toggleTask', () => {
  it('flips completion of the matching task only', () => {
    const tasks = sample();
    const result = toggleTask(tasks, 'a');
    expect(result.map((t) => t.completed)).toEqual([true, true, false]);
    expect(toggleTask(result, 'a')[0].completed).toBe(false);
    expect(result[1]).toBe(tasks[1]);
    expect(result[2]).toBe(tasks[2]);
  });

  it('does not mutate the input', () => {
    const tasks = sample();
    toggleTask(tasks, 'a');
    expect(tasks[0].completed).toBe(false);
  });

  it('leaves tasks unchanged for an unknown id', () => {
    expect(toggleTask(sample(), 'nope')).toEqual(sample());
  });
});

describe('toggleAll', () => {
  it('marks every task complete', () => {
    expect(toggleAll(sample(), true).every((t) => t.completed)).toBe(true);
  });

  it('marks every task active', () => {
    expect(toggleAll(sample(), false).every((t) => !t.completed)).toBe(true);
  });

  it('keeps the identity of tasks already in the target state', () => {
    const tasks = sample();
    const result = toggleAll(tasks, true);
    expect(result[1]).toBe(tasks[1]);
    expect(result[0]).not.toBe(tasks[0]);
    expect(tasks[0].completed).toBe(false);
  });
});

describe('renameTask', () => {
  it('renames the matching task with a normalized title', () => {
    const result = renameTask(sample(), 'b', '  New   name ');
    expect(result[1]).toEqual({ ...task('b', true), title: 'New name' });
    expect(result).toHaveLength(3);
  });

  it('deletes the task when the new title is blank', () => {
    const result = renameTask(sample(), 'b', '   ');
    expect(result.map((t) => t.id)).toEqual(['a', 'c']);
  });

  it('does not mutate the input', () => {
    const tasks = sample();
    renameTask(tasks, 'a', 'Changed');
    expect(tasks[0].title).toBe('Task a');
  });
});

describe('removeTask', () => {
  it('removes the matching task', () => {
    expect(removeTask(sample(), 'a').map((t) => t.id)).toEqual(['b', 'c']);
  });

  it('is a no-op for an unknown id', () => {
    expect(removeTask(sample(), 'nope')).toEqual(sample());
  });
});

describe('clearCompleted', () => {
  it('removes only completed tasks', () => {
    expect(clearCompleted(sample()).map((t) => t.id)).toEqual(['a', 'c']);
  });

  it('returns an empty array when everything is completed', () => {
    expect(clearCompleted([task('x', true)])).toEqual([]);
  });
});

describe('filterTasks', () => {
  it('returns all tasks for "all"', () => {
    const tasks = sample();
    expect(filterTasks(tasks, 'all')).toEqual(tasks);
  });

  it('returns only active tasks for "active"', () => {
    expect(filterTasks(sample(), 'active').map((t) => t.id)).toEqual(['a', 'c']);
  });

  it('returns only completed tasks for "completed"', () => {
    expect(filterTasks(sample(), 'completed').map((t) => t.id)).toEqual(['b']);
  });
});

describe('countActive', () => {
  it('counts tasks that are not completed', () => {
    expect(countActive(sample())).toBe(2);
    expect(countActive([])).toBe(0);
    expect(countActive([task('x', true)])).toBe(0);
  });
});

describe('parseFilter', () => {
  it.each([
    ['', 'all'],
    ['#/', 'all'],
    ['#/active', 'active'],
    ['#/completed', 'completed'],
    ['#/bogus', 'all'],
    ['active', 'active'],
    ['#active', 'active'],
  ] as const)('parses %j as %s', (hash, expected) => {
    expect(parseFilter(hash)).toBe(expected);
  });
});

describe('newId', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('returns a non-empty string', () => {
    const id = newId();
    expect(typeof id).toBe('string');
    expect(id.length).toBeGreaterThan(0);
  });

  it('returns unique ids across calls', () => {
    const ids = new Set(Array.from({ length: 1000 }, () => newId()));
    expect(ids.size).toBe(1000);
  });

  it('falls back when crypto.randomUUID is unavailable', () => {
    vi.stubGlobal('crypto', {});
    const ids = Array.from({ length: 100 }, () => newId());
    for (const id of ids) {
      expect(id).toMatch(/^[0-9a-z]+-[0-9a-z]+$/);
    }
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('falls back when crypto is undefined', () => {
    vi.stubGlobal('crypto', undefined);
    expect(newId()).toMatch(/^[0-9a-z]+-[0-9a-z]+$/);
  });
});
