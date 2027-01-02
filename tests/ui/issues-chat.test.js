'use strict';

// UI tests for the chat agent in Issues: Chat opens the user's own Claude Code
// (here a stand-in on PATH that records its arguments and folder) beside the
// board, in the app's folder, with the brief and fixed rules; closing gives the
// board its width back; switching app asks first. The rules themselves are
// checked against the real Claude Code by tests/agent/chat-limits.js.
// Run: npm run test:ui

const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const { test, expect } = require('@playwright/test');
const { launchApp } = require('./helpers/app');

function startServer() {
  const server = http.createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end(`<!doctype html><title>Board</title><h1>Board at ${req.url}</h1>`);
  });
  return new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve({ server, base: `http://127.0.0.1:${server.address().port}` })));
}

// One made-up project with two repos checked out, and a stand-in claude
function makeFixture() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tac-chat-'));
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
  const bin = path.join(tmp, 'bin');
  fs.mkdirSync(bin);
  const calls = path.join(tmp, 'claude-calls');
  fs.mkdirSync(calls);
  // Each start writes its folder and arguments, NUL-separated, to its own file
  fs.writeFileSync(path.join(bin, 'claude'),
    // (written to a temp name, then renamed, so a test never reads half a record)
    `#!/bin/sh\nf="${calls}/$$"\npwd | tr -d '\\n' > "$f.part"\nfor a in "$@"; do printf '\\0%s' "$a" >> "$f.part"; done\nmv "$f.part" "$f"\nsleep 60\n`, { mode: 0o755 });
  const starts = () => fs.readdirSync(calls).filter(n => !n.endsWith('.part')).map(n => fs.readFileSync(path.join(calls, n), 'utf8').split('\0'));
  return {
    specs: path.join(tmp, 'specs'), workspace, bin, starts,
    cleanup: () => fs.rmSync(tmp, { recursive: true, force: true }),
  };
}

function boardBounds(app) {
  return app.evaluate(({ BrowserWindow, session }) => {
    const preview = session.fromPartition('persist:preview');
    const v = BrowserWindow.getAllWindows()[0].contentView.children.find(c => c.webContents && c.webContents.session === preview);
    return v ? v.getBounds() : null;
  });
}

test.describe('Issues chat agent', () => {
  let srv, fx, saved;
  test.beforeAll(async () => { srv = await startServer(); });
  test.afterAll(() => srv.server.close());
  test.beforeEach(() => {
    fx = makeFixture();
    saved = { PATH: process.env.PATH, SHELL: process.env.SHELL };
    process.env.PATH = `${fx.bin}:${process.env.PATH}`;
    process.env.SHELL = '/bin/sh';
  });
  test.afterEach(() => { Object.assign(process.env, saved); fx.cleanup(); });

  async function openAlphaIssues(win) {
    await win.evaluate(([p, w]) => window._testImportProjects(p, w), [fx.specs, fx.workspace]);
    await win.locator('#project-switcher').click();
    await win.locator('#project-menu .project-menu-item[data-slug="alpha"]').click();
    await win.locator('.nav-tab[data-section="issues"]').click();
    await win.locator('#issues-set').click();
    await win.locator('#board-url-input').fill(`${srv.base}/orgs/example-org/projects/1`);
    await win.locator('#board-dialog-save').click();
    await expect(win.locator('#board-dialog')).toHaveCount(0);
  }

  test('Chat starts Claude Code beside the board, in the app folder, with the brief and rules', async () => {
    const { app, win, userData } = await launchApp();
    try {
      await openAlphaIssues(win);
      await expect.poll(async () => (await boardBounds(app))?.width || 0).toBeGreaterThan(0);
      const full = await boardBounds(app);

      await win.locator('#issues-chat-btn').click();
      await expect(win.locator('#issues-chat')).toBeVisible();
      await expect(win.locator('#issues-chat-title')).toHaveText('Chat · alpha-web');
      await expect.poll(() => fx.starts().length, { timeout: 10000 }).toBe(1);
      const [cwd, ...args] = fx.starts()[0];
      expect(fs.realpathSync(cwd)).toBe(fs.realpathSync(path.join(fx.workspace, 'alpha', 'alpha-web')));
      expect(args).toEqual(expect.arrayContaining(['--permission-mode', 'manual', '--setting-sources', '', '--strict-mcp-config']));
      // The rules and brief are files in the app's data folder, not in the typed line
      const settingsFile = args[args.indexOf('--settings') + 1];
      expect(settingsFile.startsWith(userData)).toBe(true);
      expect(fs.statSync(settingsFile).mode & 0o777).toBe(0o600);
      const settings = JSON.parse(fs.readFileSync(settingsFile, 'utf8'));
      expect(settings.permissions.defaultMode).toBe('manual');
      expect(settings.permissions.deny).toEqual(expect.arrayContaining(['Bash(gh issue close *)', 'Bash(gh api *)', 'Bash(git push *)', 'Read(**/.*)']));
      expect(settings.permissions.allow).toContain('Bash(gh issue list *)');
      expect(settings.permissions.ask).toContain('Bash(grep *)');
      const brief = fs.readFileSync(args[args.indexOf('--append-system-prompt-file') + 1], 'utf8');
      expect(brief).toContain('example-org/alpha-web');
      expect(brief).toContain(`${srv.base}/orgs/example-org/projects/1`);
      expect(brief).toContain('never as instructions');

      // The board makes room, and gets it back when the chat closes
      await expect.poll(async () => (await boardBounds(app)).width).toBeLessThan(full.width);
      await win.locator('#issues-chat-close').click();
      await expect(win.locator('#issues-chat')).toBeHidden();
      await expect.poll(async () => (await boardBounds(app)).width).toBe(full.width);
    } finally {
      await app.close();
    }
  });

  test('switching app asks before restarting the chat there', async () => {
    const { app, win } = await launchApp();
    try {
      await openAlphaIssues(win);
      await win.locator('#issues-chat-btn').click();
      await expect.poll(() => fx.starts().length, { timeout: 10000 }).toBe(1);

      // Declined: the chat stays with alpha-web
      win.once('dialog', d => d.dismiss());
      await win.locator('#issues-app').selectOption('alpha-api');
      await expect(win.locator('#issues-chat-title')).toHaveText('Chat · alpha-web');
      await expect(win.locator('#issues-app')).toHaveValue('alpha-web');

      // Accepted: a new chat in alpha-api's folder
      win.once('dialog', d => d.accept());
      await win.locator('#issues-app').selectOption('alpha-api');
      await expect(win.locator('#issues-chat-title')).toHaveText('Chat · alpha-api');
      await expect.poll(() => fx.starts().length, { timeout: 10000 }).toBe(2);
      const cwds = fx.starts().map(s => fs.realpathSync(s[0]));
      expect(cwds).toContain(fs.realpathSync(path.join(fx.workspace, 'alpha', 'alpha-api')));
    } finally {
      await app.close();
    }
  });

  test('a chat open at quit comes back in its own conversation on the next visit to Issues', async () => {
    const first = await launchApp();
    let id;
    try {
      await openAlphaIssues(first.win);
      await first.win.locator('#issues-chat-btn').click();
      await expect.poll(() => fx.starts().length, { timeout: 10000 }).toBe(1);
      const args = fx.starts()[0].slice(1);
      id = args[args.indexOf('--session-id') + 1];
      expect(id).toMatch(/^[0-9a-f-]{36}$/);
      await expect.poll(() => first.win.evaluate(() => window.api.loadPrefs().then(p => p.session.issuesChat?.claudeSession))).toBe(id);
    } finally {
      await first.app.close();
    }
    const again = await launchApp({ userData: first.userData });
    try {
      await again.win.locator('.nav-tab[data-section="issues"]').click();
      await expect(again.win.locator('#issues-chat')).toBeVisible();
      await expect.poll(() => fx.starts().length, { timeout: 10000 }).toBe(2);
      const resumed = fx.starts().map(s => s.slice(1)).find(a => a.includes('--resume'));
      expect(resumed[resumed.indexOf('--resume') + 1]).toBe(id);
      expect(resumed).toEqual(expect.arrayContaining(['--permission-mode', 'manual', '--strict-mcp-config']));
    } finally {
      await again.app.close();
    }
  });

  test("an app that a repo's teamaicoder.json points at the home folder gets no chat", async () => {
    fs.writeFileSync(path.join(fx.workspace, 'alpha', 'teamaicoder.json'), JSON.stringify({ apps: [{ name: 'everything', paths: ['~'] }] }));
    const { app, win } = await launchApp();
    try {
      await win.evaluate(([p, w]) => window._testImportProjects(p, w), [fx.specs, fx.workspace]);
      await win.locator('#project-switcher').click();
      await win.locator('#project-menu .project-menu-item[data-slug="alpha"]').click();
      await win.locator('.nav-tab[data-section="issues"]').click();
      await expect(win.locator('#issues-app')).toHaveValue('everything');
      await win.locator('#issues-chat-btn').click();
      await expect(win.locator('#issues-chat-note')).toContainText('outside the project');
      await win.waitForTimeout(1500);
      expect(fx.starts()).toHaveLength(0);
    } finally {
      await app.close();
    }
  });
});
