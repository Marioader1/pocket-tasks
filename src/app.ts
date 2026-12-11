import {
  MAX_TITLE_LENGTH,
  addTask,
  clearCompleted,
  countActive,
  filterTasks,
  parseFilter,
  removeTask,
  renameTask,
  toggleAll,
  toggleTask,
  type Filter,
  type Task,
} from './tasks.ts';
import { STORAGE_KEY, defaultStorage, loadTasks, saveTasks } from './storage.ts';

export interface AppOptions {
  /** Where tasks are saved. Defaults to localStorage; pass null to disable saving. */
  storage?: Storage | null;
}

export interface App {
  /** Removes global listeners and empties the root element. */
  destroy(): void;
}

// Static markup only: user content is never put through innerHTML.
const TEMPLATE = `
  <main class="app">
    <header class="app-header">
      <h1 class="app-title">Pocket Tasks</h1>
      <form class="new-task" autocomplete="off">
        <label for="new-task" class="visually-hidden">New task</label>
        <input id="new-task" name="title" type="text" placeholder="What needs doing?" maxlength="${MAX_TITLE_LENGTH}" />
        <button type="submit" class="add-button">Add</button>
      </form>
    </header>
    <section class="main" hidden>
      <div class="toggle-all-row">
        <input id="toggle-all" class="toggle-all" type="checkbox" />
        <label for="toggle-all">Mark all as complete</label>
      </div>
      <ul class="task-list"></ul>
    </section>
    <p class="empty-state" role="status"></p>
    <footer class="footer" hidden>
      <span class="count" aria-live="polite"></span>
      <nav class="filters" aria-label="Filter tasks">
        <a href="#/" data-filter="all">All</a>
        <a href="#/active" data-filter="active">Active</a>
        <a href="#/completed" data-filter="completed">Completed</a>
      </nav>
      <button type="button" class="clear-completed">Clear completed</button>
    </footer>
  </main>
`;

function query<T extends Element>(root: ParentNode, selector: string): T {
  const el = root.querySelector<T>(selector);
  if (!el) throw new Error(`Pocket Tasks: missing element ${selector}`);
  return el;
}

function idOf(el: Element): string {
  return el.closest<HTMLElement>('li.task')?.dataset.id ?? '';
}

export function createApp(root: HTMLElement, options: AppOptions = {}): App {
  const storage = options.storage === undefined ? defaultStorage() : options.storage;

  root.innerHTML = TEMPLATE;
  const form = query<HTMLFormElement>(root, '.new-task');
  const input = query<HTMLInputElement>(root, '#new-task');
  const main = query<HTMLElement>(root, '.main');
  const toggleAllBox = query<HTMLInputElement>(root, '.toggle-all');
  const list = query<HTMLUListElement>(root, '.task-list');
  const empty = query<HTMLParagraphElement>(root, '.empty-state');
  const footer = query<HTMLElement>(root, '.footer');
  const count = query<HTMLElement>(root, '.count');
  const clearButton = query<HTMLButtonElement>(root, '.clear-completed');
  const filterLinks = Array.from(root.querySelectorAll<HTMLAnchorElement>('.filters a'));

  let tasks: readonly Task[] = loadTasks(storage);
  let filter: Filter = parseFilter(window.location.hash);
  let editingId: string | null = null;

  function update(next: readonly Task[]): void {
    tasks = next;
    saveTasks(tasks, storage);
    render();
  }

  function findItem(id: string): HTMLLIElement | undefined {
    return Array.from(list.children).find(
      (li): li is HTMLLIElement => li instanceof HTMLLIElement && li.dataset.id === id,
    );
  }

  function renderItem(task: Task): HTMLLIElement {
    const li = document.createElement('li');
    li.className = 'task';
    li.dataset.id = task.id;
    if (task.completed) li.classList.add('completed');

    if (task.id === editingId) {
      li.classList.add('editing');
      const edit = document.createElement('input');
      edit.type = 'text';
      edit.className = 'edit-input';
      edit.value = task.title;
      edit.maxLength = MAX_TITLE_LENGTH;
      edit.setAttribute('aria-label', `Edit “${task.title}”`);
      li.append(edit);
      return li;
    }

    const toggle = document.createElement('input');
    toggle.type = 'checkbox';
    toggle.className = 'toggle';
    toggle.checked = task.completed;
    toggle.setAttribute('aria-label', `Mark “${task.title}” as complete`);

    const title = document.createElement('span');
    title.className = 'title';
    title.textContent = task.title;
    title.title = 'Double-click to edit';

    const editButton = document.createElement('button');
    editButton.type = 'button';
    editButton.className = 'edit';
    editButton.textContent = '✎';
    editButton.setAttribute('aria-label', `Edit “${task.title}”`);

    const deleteButton = document.createElement('button');
    deleteButton.type = 'button';
    deleteButton.className = 'destroy';
    deleteButton.textContent = '×';
    deleteButton.setAttribute('aria-label', `Delete “${task.title}”`);

    li.append(toggle, title, editButton, deleteButton);
    return li;
  }

  function render(): void {
    const visible = filterTasks(tasks, filter);
    list.replaceChildren(...visible.map(renderItem));

    const active = countActive(tasks);
    const completed = tasks.length - active;
    const hasTasks = tasks.length > 0;

    main.hidden = !hasTasks;
    footer.hidden = !hasTasks;
    toggleAllBox.checked = hasTasks && active === 0;
    count.textContent = `${active} ${active === 1 ? 'task' : 'tasks'} left`;
    clearButton.hidden = completed === 0;

    for (const link of filterLinks) {
      if (link.dataset.filter === filter) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }

    let message = '';
    if (!hasTasks) message = 'No tasks yet. Add one above.';
    else if (visible.length === 0)
      message = filter === 'active' ? 'All done! Nothing left to do.' : 'No completed tasks yet.';
    empty.textContent = message;
    empty.hidden = message === '';
  }

  function focusEditButton(id: string): void {
    findItem(id)?.querySelector<HTMLButtonElement>('.edit')?.focus();
  }

  function startEdit(id: string): void {
    editingId = id;
    render();
    const edit = findItem(id)?.querySelector<HTMLInputElement>('.edit-input');
    edit?.focus();
    edit?.select();
  }

  function commitEdit(id: string, value: string): void {
    // Guard: Enter, Escape and blur can all fire for the same edit.
    if (editingId !== id) return;
    editingId = null;
    update(renameTask(tasks, id, value));
    focusEditButton(id);
  }

  function cancelEdit(): void {
    const id = editingId;
    if (id === null) return;
    editingId = null;
    render();
    focusEditButton(id);
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const next = addTask(tasks, input.value);
    input.value = '';
    if (next !== tasks) update(next);
  });

  toggleAllBox.addEventListener('change', () => {
    update(toggleAll(tasks, toggleAllBox.checked));
  });

  clearButton.addEventListener('click', () => {
    update(clearCompleted(tasks));
  });

  list.addEventListener('change', (event) => {
    const target = event.target;
    if (target instanceof HTMLInputElement && target.classList.contains('toggle')) {
      update(toggleTask(tasks, idOf(target)));
    }
  });

  list.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    if (target.closest('.destroy')) update(removeTask(tasks, idOf(target)));
    else if (target.closest('.edit')) startEdit(idOf(target));
  });

  list.addEventListener('dblclick', (event) => {
    const target = event.target;
    if (target instanceof Element && target.closest('.title')) startEdit(idOf(target));
  });

  list.addEventListener('keydown', (event) => {
    const target = event.target;
    if (!(target instanceof HTMLInputElement) || !target.classList.contains('edit-input')) return;
    if (event.key === 'Enter') {
      event.preventDefault();
      commitEdit(idOf(target), target.value);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      cancelEdit();
    }
  });

  list.addEventListener('focusout', (event) => {
    const target = event.target;
    if (target instanceof HTMLInputElement && target.classList.contains('edit-input')) {
      commitEdit(idOf(target), target.value);
    }
  });

  const onHashChange = (): void => {
    filter = parseFilter(window.location.hash);
    render();
  };

  // Keep several open tabs in sync.
  const onStorage = (event: StorageEvent): void => {
    if (event.key !== STORAGE_KEY) return;
    tasks = loadTasks(storage);
    editingId = null;
    render();
  };

  window.addEventListener('hashchange', onHashChange);
  window.addEventListener('storage', onStorage);

  render();

  return {
    destroy() {
      window.removeEventListener('hashchange', onHashChange);
      window.removeEventListener('storage', onStorage);
      root.replaceChildren();
    },
  };
}
