import { dedupeTasks, isTask, normalizeTitle, type Task } from './tasks.ts';

/** Backup files are plain JSON; the format is documented in docs/data-format.md. */
export const BACKUP_FORMAT = 1;
export const MAX_BACKUP_BYTES = 5 * 1024 * 1024;

export interface Backup {
  app: 'pocket-tasks';
  format: number;
  exportedAt: string;
  tasks: Task[];
}

export function createBackup(tasks: readonly Task[], now: Date = new Date()): string {
  const backup: Backup = { app: 'pocket-tasks', format: BACKUP_FORMAT, exportedAt: now.toISOString(), tasks: [...tasks] };
  return `${JSON.stringify(backup, null, 2)}\n`;
}

export function backupFileName(now: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `pocket-tasks-backup-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}.json`;
}

export class BackupError extends Error {}

/**
 * Reads a backup file. Accepts this app's backup format or a bare array of tasks.
 * Throws BackupError with a message that can be shown to the user.
 */
export function parseBackup(text: string): Task[] {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new BackupError('That file isn’t a Pocket Tasks backup.');
  }
  const list: unknown =
    Array.isArray(data) ? data : typeof data === 'object' && data !== null ? (data as { tasks?: unknown }).tasks : undefined;
  if (!Array.isArray(list)) throw new BackupError('That file isn’t a Pocket Tasks backup.');

  const tasks = list
    .filter(isTask)
    .map((t) => ({ ...t, title: normalizeTitle(t.title) }))
    .filter((t) => t.title !== '');
  if (list.length > 0 && tasks.length === 0) throw new BackupError('No readable tasks were found in that file.');
  return [...dedupeTasks(tasks)];
}
