# Data format

Pocket Tasks keeps everything in your browser. This page describes exactly what it stores and what a backup file contains, so you can read, move or rescue your data with any tool.

## Where tasks are stored

| `localStorage` key                  | Contents                                                                 |
| ----------------------------------- | ------------------------------------------------------------------------ |
| `pocket-tasks:v1`                   | Your tasks: a JSON array of task objects (below).                        |
| `pocket-tasks:v1:unreadable:<hash>` | An untouched copy of saved data the app couldn't fully read. Never deleted by the app. |

The cached app files (for offline use) live in the browser's Cache Storage under names starting with `pocket-tasks-`. They contain no personal data.

## Task object

```json
{
  "id": "6f1c2a1e-3b0d-4d1f-9a55-0c8f3e7d2b10",
  "title": "Buy milk",
  "completed": false,
  "createdAt": 1765440000000
}
```

| Field       | Type    | Meaning                                                   |
| ----------- | ------- | --------------------------------------------------------- |
| `id`        | string  | Unique, non-empty. Usually a UUID.                        |
| `title`     | string  | Up to 500 characters, trimmed, single spaces.             |
| `completed` | boolean | Whether the task is done.                                 |
| `createdAt` | number  | When the task was created, in milliseconds since 1970 UTC. |

Order in the array is display order.

## Backup file

**Export backup** downloads `pocket-tasks-backup-YYYY-MM-DD.json`:

```json
{
  "app": "pocket-tasks",
  "format": 1,
  "exportedAt": "2026-12-11T10:00:00.000Z",
  "tasks": [
    { "id": "…", "title": "Buy milk", "completed": false, "createdAt": 1765440000000 }
  ]
}
```

**Import backup** also accepts a bare JSON array of task objects. Importing **merges**: tasks whose `id` is already present are skipped, so nothing you have is overwritten. Malformed entries are skipped and titles are cleaned up.

## Compatibility promise

- Every future version of Pocket Tasks reads data saved by any earlier version, from `localStorage` and from backup files.
- Fields the app doesn't know about (for example, written by a newer version) are kept when tasks are edited.
- If a change ever needs a new storage format, it gets a new key (for example `pocket-tasks:v2`), and the old data is migrated without being deleted.
- Breaking changes to this format would need a new major version, as described in the [changelog](../CHANGELOG.md).
