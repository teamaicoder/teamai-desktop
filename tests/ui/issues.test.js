'use strict';

// UI tests for the Issues section: each app's board (a GitHub Project page,
// here a stand-in on a local server) shown in a preview view with the shared
// browser sign-in, the empty states, switching apps, and boards kept across
// restarts. Run: npm run test:ui

const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const { test, expect } = require('@playwright/test');
const { launchApp } = require('./helpers/app');

// A stand-in board site that records each request's path and cookies
function startServer() {
  const requests = [];
  const server = http.createServer((req, res) => {
    requests.push({ path: req.url, cookie: req.headers.cookie || '' });
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end(`<!doctype html><title>Board ${req.url}</title><h1>Board at ${req.url}</h1>`);
  });
  return new Promise(resolve => server.listen(0, '127.0.0.1', () => {
    resolve({ server, base: `http://127.0.0.1:${server.address().port}`, requests });
  }));
}

// One made-up project with two repos checked out
function makeFixture() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tac-issues-'));
  const portfolio = path.join(tmp, 'specs', 'portfolio');
  const workspace = path.join(tmp, 'workspace');
  fs.mkdirSync(portfolio, { recursive: true });
  fs.writeFileSync(path.join(portfolio, 'alpha.md'),
    '---\nslug: alpha\ntitle: Alpha App\nrepos:\n  - github.com/example-org/alpha-web\n  - github.com/example-org/alpha-api\n---\n');
  for (const name of ['alpha-web', 'alpha-api']) {
    const dir = path.join(workspace, 'alpha', name);
    fs.mkdirSync(path.join(dir, '.git'), { recursive: true });
    fs.writeFileSync(path.join(dir, '.git', 'config'), `[remote "origin"]\n\turl = git@github.com:example-org/${name}.git\n`);
  }
  return { specs: path.join(tmp, 'specs'), workspace, cleanup: () => fs.rmSync(tmp, { recursive: true, force: true }) };
}

// Preview views attached to the window (the board's included), read in main
function shownPreviewViews(app) {
  return app.evaluate(({ BrowserWindow, session }) => {
    const preview = session.fromPartition('persist:preview');
    const win = BrowserWindow.getAllWindows()[0];
    return win.contentView.children
      .filter(v => v.webContents && v.webContents.session === preview)
      .map(v => ({ url: v.webContents.getURL(), bounds: v.getBounds() }));
  });
}

async function chooseAlpha(win, fx) {
  await win.evaluate(([p, w]) => window._testImportProjects(p, w), [fx.specs, fx.workspace]);
  await win.locator('#project-switcher').click();
  await win.locator('#project-menu .project-menu-item[data-slug="alpha"]').click();
  await expect(win.locator('#project-switcher')).toContainText('Alpha App');
}

async function setBoard(win, url) {
  await win.locator('#issues-set').click();
  const input = win.locator('#board-url-input');
  await input.fill(url);
  await win.locator('#board-dialog-save').click();
  await expect(win.locator('#board-dialog')).toHaveCount(0);
}

test.describe('Issues', () => {
  let srv;
  let fx;
  test.beforeAll(async () => { srv = await startServer(); });
  test.afterAll(async () => { srv.server.close(); });
  test.beforeEach(() => { fx = makeFixture(); srv.requests.length = 0; });
  test.afterEach(() => fx.cleanup());

  test('without a project it offers to add one; without a board it offers to set one', async () => {
    const { app, win } = await launchApp();
    try {
      await win.locator('.nav-tab[data-section="issues"]').click();
      // No projects yet: it offers to add one
      await expect(win.locator('#issues-empty-title')).toHaveText('Add a project first');
      await expect(win.locator('#issues-app')).toBeHidden();
      await expect(win.locator('#issues-empty-action')).toHaveText('Add project folder…');

      await chooseAlpha(win, fx);
      await win.locator('.nav-tab[data-section="issues"]').click();
      await expect(win.locator('#issues-empty-title')).toHaveText('No board for alpha-web');
      await expect(win.locator('#issues-app option')).toHaveText(['alpha-web (no board)', 'alpha-api (no board)']);
      await expect(win.locator('#issues-reload')).toBeDisabled();
      await expect(win.locator('#issues-empty-action')).toHaveText('Set board…');
      expect(await shownPreviewViews(app)).toEqual([]);
    } finally {
      await app.close();
    }
  });

  test('a board opens in a preview view in the section, per app, and hides when you leave', async () => {
    const { app, win } = await launchApp();
    const board = `${srv.base}/orgs/example-org/projects/1`;
    try {
      await chooseAlpha(win, fx);
      await win.locator('.nav-tab[data-section="issues"]').click();

      // The dialog refuses a non-web address and notes a non-GitHub one
      await win.locator('#issues-empty-action').click();
      const input = win.locator('#board-url-input');
      await input.fill('not a url');
      await win.locator('#board-dialog-save').click();
      await expect(win.locator('#board-url-invalid')).toBeVisible();
      await input.fill('https://github.com/orgs/example-org/projects/7');
      await expect(win.locator('#board-url-hint')).toBeHidden();
      await input.fill(board);
      await expect(win.locator('#board-url-hint')).toBeVisible();
      await win.locator('#board-dialog-save').click();

      // Shown in the section's host, on the shared preview session
      await expect(win.locator('#issues-empty')).toBeHidden();
      await expect(win.locator('#issues-url')).toHaveText(board);
      await expect.poll(async () => (await shownPreviewViews(app)).map(v => v.url)).toEqual([board]);
      const host = await win.locator('#issues-host').boundingBox();
      const [view] = await shownPreviewViews(app);
      expect(Math.abs(view.bounds.y - host.y)).toBeLessThanOrEqual(1);
      expect(Math.abs(view.bounds.height - host.height)).toBeLessThanOrEqual(1);
      await expect(win.locator('#issues-app option').first()).toHaveText('alpha-web');

      // The other app has its own (empty) board; switching back shows the first again
      await win.locator('#issues-app').selectOption('alpha-api');
      await expect(win.locator('#issues-empty-title')).toHaveText('No board for alpha-api');
      await expect.poll(async () => (await shownPreviewViews(app)).length).toBe(0);
      await setBoard(win, `${srv.base}/orgs/example-org/projects/2`);
      await expect.poll(async () => (await shownPreviewViews(app)).map(v => v.url)).toEqual([`${srv.base}/orgs/example-org/projects/2`]);
      await win.locator('#issues-app').selectOption('alpha-web');
      await expect.poll(async () => (await shownPreviewViews(app)).map(v => v.url)).toEqual([board]);

      // Leaving the section hides the board; coming back shows it without reloading
      const loads = srv.requests.length;
      await win.locator('.nav-tab[data-section="build"]').click();
      await expect.poll(async () => (await shownPreviewViews(app)).length).toBe(0);
      await win.locator('.nav-tab[data-section="issues"]').click();
      await expect.poll(async () => (await shownPreviewViews(app)).length).toBe(1);
      expect(srv.requests.length).toBe(loads);

      // Removing the board brings the empty state back
      await setBoard(win, '');
      await expect(win.locator('#issues-empty-title')).toHaveText('No board for alpha-web');
      await expect.poll(async () => (await shownPreviewViews(app)).length).toBe(0);
    } finally {
      await app.close();
    }
  });

  test('the board uses the sign-in shared with browser tabs', async () => {
    const { app, win } = await launchApp();
    try {
      // A sign-in cookie set in the shared preview session, as a browser tab would
      await app.evaluate(({ session }, url) => session.fromPartition('persist:preview').cookies.set({
        url, name: 'gh_session', value: 'signed-in', expirationDate: Math.floor(Date.now() / 1000) + 3600,
      }), srv.base);
      await chooseAlpha(win, fx);
      await win.locator('.nav-tab[data-section="issues"]').click();
      await setBoard(win, `${srv.base}/orgs/example-org/projects/3`);
      await expect.poll(() => srv.requests.find(r => r.path === '/orgs/example-org/projects/3')?.cookie || '').toContain('gh_session=signed-in');
    } finally {
      await app.close();
    }
  });

  test('boards, the chosen app and the open Issues section survive a restart', async () => {
    const first = await launchApp();
    await chooseAlpha(first.win, fx);
    await first.win.locator('.nav-tab[data-section="issues"]').click();
    await first.win.locator('#issues-app').selectOption('alpha-api');
    await setBoard(first.win, `${srv.base}/orgs/example-org/projects/4`);
    await expect.poll(async () => (await shownPreviewViews(first.app)).length).toBe(1);
    await expect.poll(() => first.win.evaluate(() => window.api.loadPrefs().then(p => p.session && p.session.activeSection)), { timeout: 8000 }).toBe('issues');
    await first.app.close();

    const { app, win } = await launchApp({ userData: first.userData });
    try {
      await expect(win.locator('#section-issues')).toHaveClass(/active/);
      await expect(win.locator('#issues-app')).toHaveValue('alpha-api');
      await expect.poll(async () => (await shownPreviewViews(app)).map(v => v.url)).toEqual([`${srv.base}/orgs/example-org/projects/4`]);
      const prefs = await win.evaluate(() => window.api.loadPrefs());
      expect(prefs.issueBoards).toEqual({ alpha: { 'alpha-api': `${srv.base}/orgs/example-org/projects/4` } });
      expect(prefs.issuesApp).toEqual({ alpha: 'alpha-api' });
    } finally {
      await app.close();
    }
  });
});
