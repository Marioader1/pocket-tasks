// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp, type App } from './app.ts';
import { STORAGE_KEY } from './storage.ts';

let root: HTMLElement;
let app: App | undefined;

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

function mount(): void {
  app = createApp(root);
}

function $(selector: string): HTMLElement {
  const el = root.querySelector<HTMLElement>(selector);
  if (!el) throw new Error(`missing ${selector}`);
  return el;
}

function add(title: string): void {
  const input = $('#new-task') as HTMLInputElement;
  input.value = title;
  $('form.new-task').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
}

function titles(): string[] {
  return Array.from(root.querySelectorAll('.task .title'), (el) => el.textContent ?? '');
}

function item(title: string): HTMLLIElement {
  const li = Array.from(root.querySelectorAll<HTMLLIElement>('.task')).find(
    (el) => el.querySelector('.title')?.textContent === title,
  );
  if (!li) throw new Error(`no task "${title}"`);
  return li;
}

function press(el: Element, key: string): void {
  el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
}

beforeEach(() => {
  localStorage.clear();
  window.location.hash = '';
  root = document.createElement('div');
  document.body.append(root);
});

afterEach(async () => {
  app?.destroy();
  app = undefined;
  root.remove();
  window.location.hash = '';
  await tick();
});

describe('Pocket Tasks app', () => {
  it('starts empty with the list and footer hidden', () => {
    mount();
    expect($('.main').hidden).toBe(true);
    expect($('.footer').hidden).toBe(true);
    expect($('.empty-state').textContent).toMatch(/no tasks yet/i);
  });

  it('adds a task from the form and clears the input', () => {
    mount();
    add('  Buy milk  ');
    expect(titles()).toEqual(['Buy milk']);
    expect(($('#new-task') as HTMLInputElement).value).toBe('');
    expect($('.count').textContent).toBe('1 task left');
    expect($('.main').hidden).toBe(false);
    expect($('.empty-state').hidden).toBe(true);
  });

  it('ignores blank input', () => {
    mount();
    add('   ');
    expect(titles()).toEqual([]);
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('toggles a task as completed', () => {
    mount();
    add('Write tests');
    add('Ship it');
    (item('Write tests').querySelector('.toggle') as HTMLInputElement).click();
    expect(item('Write tests').classList.contains('completed')).toBe(true);
    expect($('.count').textContent).toBe('1 task left');
    expect($('.clear-completed').hidden).toBe(false);
  });

  it('marks all tasks complete with the toggle-all checkbox', () => {
    mount();
    add('A');
    add('B');
    ($('.toggle-all') as HTMLInputElement).click();
    expect(root.querySelectorAll('.task.completed')).toHaveLength(2);
    expect($('.count').textContent).toBe('0 tasks left');
  });

  it('deletes a task', () => {
    mount();
    add('Delete me');
    (item('Delete me').querySelector('.destroy') as HTMLButtonElement).click();
    expect(titles()).toEqual([]);
    expect($('.main').hidden).toBe(true);
  });

  it('edits a task and commits with Enter', () => {
    mount();
    add('Old title');
    (item('Old title').querySelector('.edit') as HTMLButtonElement).click();
    const edit = $('.edit-input') as HTMLInputElement;
    expect(document.activeElement).toBe(edit);
    edit.value = 'New title';
    press(edit, 'Enter');
    expect(titles()).toEqual(['New title']);
    expect(root.querySelector('.edit-input')).toBeNull();
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')[0].title).toBe('New title');
  });

  it('starts editing on double-click and cancels with Escape', () => {
    mount();
    add('Keep me');
    item('Keep me')
      .querySelector('.title')!
      .dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    const edit = $('.edit-input') as HTMLInputElement;
    edit.value = 'Changed';
    press(edit, 'Escape');
    expect(titles()).toEqual(['Keep me']);
    expect(root.querySelector('.edit-input')).toBeNull();
  });

  it('commits an edit on blur and deletes the task when the title is blank', () => {
    mount();
    add('Soon gone');
    (item('Soon gone').querySelector('.edit') as HTMLButtonElement).click();
    const edit = $('.edit-input') as HTMLInputElement;
    edit.value = '   ';
    edit.blur();
    expect(titles()).toEqual([]);
  });

  it('filters tasks by the URL hash', async () => {
    mount();
    add('Done');
    add('Todo');
    (item('Done').querySelector('.toggle') as HTMLInputElement).click();

    window.location.hash = '#/active';
    await tick();
    expect(titles()).toEqual(['Todo']);
    expect($('a[data-filter="active"]').getAttribute('aria-current')).toBe('page');
    expect($('a[data-filter="all"]').hasAttribute('aria-current')).toBe(false);

    window.location.hash = '#/completed';
    await tick();
    expect(titles()).toEqual(['Done']);

    window.location.hash = '#/';
    await tick();
    expect(titles()).toEqual(['Done', 'Todo']);
  });

  it('shows an empty message when a filter has no matches', async () => {
    mount();
    add('Todo');
    window.location.hash = '#/completed';
    await tick();
    expect(titles()).toEqual([]);
    expect($('.empty-state').hidden).toBe(false);
    expect($('.empty-state').textContent).toMatch(/no completed tasks/i);
  });

  it('clears completed tasks', () => {
    mount();
    add('Done');
    add('Todo');
    (item('Done').querySelector('.toggle') as HTMLInputElement).click();
    ($('.clear-completed') as HTMLButtonElement).click();
    expect(titles()).toEqual(['Todo']);
    expect($('.clear-completed').hidden).toBe(true);
  });

  it('persists tasks across app instances', () => {
    mount();
    add('Remember me');
    (item('Remember me').querySelector('.toggle') as HTMLInputElement).click();
    app?.destroy();

    mount();
    expect(titles()).toEqual(['Remember me']);
    expect(item('Remember me').classList.contains('completed')).toBe(true);
  });

  it('reloads when another tab changes the saved tasks', () => {
    mount();
    add('Mine');
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify([{ id: 'x', title: 'From another tab', completed: false, createdAt: 1 }]),
    );
    window.dispatchEvent(new StorageEvent('storage', { key: STORAGE_KEY }));
    expect(titles()).toEqual(['From another tab']);
  });

  it('renders titles as text, never as HTML', () => {
    mount();
    const nasty = '<img src=x onerror=alert(1)>';
    add(nasty);
    expect(titles()).toEqual([nasty]);
    expect(root.querySelector('img')).toBeNull();
  });

  it('works without storage', () => {
    app = createApp(root, { storage: null });
    add('Ephemeral');
    expect(titles()).toEqual(['Ephemeral']);
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });
});
