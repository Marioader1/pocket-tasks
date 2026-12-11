import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';

const ORIGIN = 'http://localhost:4173';

declare global {
  interface Window {
    __cspViolations: string[];
  }
}

// Every test fails on page errors, console errors or Content Security Policy violations.
let problems: string[];

test.beforeEach(async ({ page }) => {
  problems = [];
  page.on('pageerror', (error) => problems.push(`page error: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(`console error: ${message.text()}`);
  });
  await page.addInitScript(() => {
    window.__cspViolations = [];
    document.addEventListener('securitypolicyviolation', (event) => {
      window.__cspViolations.push(`${event.violatedDirective} blocked ${event.blockedURI}`);
    });
  });
});

test.afterEach(async ({ page }) => {
  const violations = await page.evaluate(() => window.__cspViolations ?? []).catch(() => []);
  expect([...problems, ...violations.map((v) => `CSP violation: ${v}`)]).toEqual([]);
});

async function add(page: Page, title: string): Promise<void> {
  await page.locator('#new-task').fill(title);
  await page.locator('#new-task').press('Enter');
  await expect(page.locator('li.task .title', { hasText: title })).toBeVisible();
}

const titles = (page: Page) => page.locator('li.task .title');

test('tasks survive a reload', async ({ page }) => {
  await page.goto('/');
  await add(page, 'Water the plants');
  await add(page, 'Call the bank');
  await page.locator('li.task', { hasText: 'Water the plants' }).locator('.toggle').check();

  await page.reload();

  await expect(titles(page)).toHaveText(['Water the plants', 'Call the bank']);
  await expect(page.locator('li.task', { hasText: 'Water the plants' }).locator('.toggle')).toBeChecked();
  await expect(page.locator('.count')).toHaveText('1 task left');
});

test('works offline after the first visit', async ({ page, context }) => {
  await page.goto('/');
  await page.evaluate(() => navigator.serviceWorker.ready);
  // The first visit installs the service worker; it controls the page once it has claimed it.
  if (!(await page.evaluate(() => Boolean(navigator.serviceWorker.controller)))) {
    await page.reload();
  }
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);

  await add(page, 'Read offline');

  await context.setOffline(true);
  try {
    await page.reload();
    await expect(page.locator('h1')).toHaveText('Pocket Tasks');
    await expect(titles(page)).toHaveText(['Read offline']);
    await add(page, 'Added offline');
    await expect(page.locator('.count')).toHaveText('2 tasks left');
  } finally {
    await context.setOffline(false);
  }
});

test('a deleted task can be undone and returns to the same position', async ({ page }) => {
  await page.goto('/');
  await add(page, 'First');
  await add(page, 'Second');
  await add(page, 'Third');

  await page.locator('li.task', { hasText: 'Second' }).locator('.destroy').click();
  await expect(titles(page)).toHaveText(['First', 'Third']);
  await expect(page.locator('.toast-message')).toHaveText('Deleted “Second”');

  await page.locator('.toast .toast-undo').click();
  await expect(titles(page)).toHaveText(['First', 'Second', 'Third']);
  await expect(page.locator('.toast')).toBeHidden();

  await page.reload();
  await expect(titles(page)).toHaveText(['First', 'Second', 'Third']);
});

test('a backup can be exported and imported again', async ({ page }) => {
  await page.goto('/');
  await add(page, 'Pay rent');
  await add(page, 'Book dentist');
  await page.locator('li.task', { hasText: 'Pay rent' }).locator('.toggle').check();

  const downloadPromise = page.waitForEvent('download');
  await page.locator('.export-backup').click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/^pocket-tasks-backup-\d{4}-\d{2}-\d{2}\.json$/);
  const path = await download.path();
  const backup = JSON.parse(await readFile(path, 'utf8'));
  expect(backup).toMatchObject({ app: 'pocket-tasks', format: 1 });
  expect(backup.tasks).toHaveLength(2);

  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await expect(titles(page)).toHaveCount(0);
  await expect(page.locator('.empty-state')).toHaveText(/no tasks yet/i);

  await page.locator('.import-input').setInputFiles(path);
  await expect(page.locator('.toast-message')).toHaveText('Imported 2 tasks.');
  await expect(titles(page)).toHaveText(['Pay rent', 'Book dentist']);
  await expect(page.locator('li.task', { hasText: 'Pay rent' }).locator('.toggle')).toBeChecked();

  await page.reload();
  await expect(titles(page)).toHaveText(['Pay rent', 'Book dentist']);
});

test('the page never contacts another origin', async ({ page }) => {
  const requests: string[] = [];
  page.on('request', (request) => requests.push(request.url()));

  await page.goto('/');
  await add(page, 'Stay private');
  await page.locator('li.task .toggle').check();
  await page.reload();
  await expect(titles(page)).toHaveText(['Stay private']);

  expect(requests.length).toBeGreaterThan(0);
  const foreign = requests.filter((url) => !url.startsWith(`${ORIGIN}/`) && !url.startsWith('blob:') && !url.startsWith('data:'));
  expect(foreign).toEqual([]);
});

test('the install manifest and its icons are served', async ({ page }) => {
  await page.goto('/');
  const href = await page.locator('link[rel="manifest"]').getAttribute('href');
  expect(href).toBeTruthy();
  const manifestUrl = new URL(href as string, page.url()).href;

  const response = await page.request.get(manifestUrl);
  expect(response.status()).toBe(200);
  const manifest = await response.json();
  expect(manifest).toMatchObject({ name: 'Pocket Tasks', start_url: './', display: 'standalone' });
  expect(manifest.icons.length).toBeGreaterThan(0);

  for (const icon of manifest.icons as { src: string }[]) {
    const iconResponse = await page.request.get(new URL(icon.src, manifestUrl).href);
    expect(iconResponse.status(), icon.src).toBe(200);
  }

  const appleIcon = await page.locator('link[rel="apple-touch-icon"]').getAttribute('href');
  expect((await page.request.get(new URL(appleIcon as string, page.url()).href)).status()).toBe(200);
});
