'use strict';

// What a new user meets first: help in Chat + Preview until Claude Code runs,
// and a sidebar without dot-folders unless View ▸ Show Hidden Files is on.
// Run: npm run test:ui

const { test, expect } = require('@playwright/test');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { launchApp, clickTabAddItem, makeTempDir, navigateSidebarTo } = require('./helpers/app');

// A stand-in `claude` on PATH that records each start and keeps running,
// under a plain /bin/sh so no shell profile or alias can reach a real one
function standInClaude() {
  const bin = fs.mkdtempSync(path.join(os.tmpdir(), 'tac-bin-'));
  const marker = path.join(bin, 'calls.txt');
  fs.writeFileSync(path.join(bin, 'claude'), `#!/bin/sh\necho started >> "${marker}"\nsleep 60\n`, { mode: 0o755 });
  const saved = { PATH: process.env.PATH, SHELL: process.env.SHELL };
  process.env.PATH = `${bin}:${process.env.PATH}`;
  process.env.SHELL = '/bin/sh';
  const started = () => (fs.existsSync(marker) ? fs.readFileSync(marker, 'utf8') : '');
  const restore = () => { Object.assign(process.env, saved); fs.rmSync(bin, { recursive: true, force: true }); };
  return { started, restore };
}

test.describe('first run', () => {
  let tmp;
  test.beforeEach(() => { tmp = makeTempDir(); });
  test.afterEach(() => tmp.cleanup());

  test('Chat + Preview says what to do, and Start Claude here starts it', async () => {
    const claude = standInClaude();
    const { app, win } = await launchApp();
    try {
      await navigateSidebarTo(win, tmp.dir);
      await clickTabAddItem(win, 'New Chat + Preview');
      const pane = win.locator('#tab-content .tab-pane.active');
      const hint = pane.locator('.split-hint');
      await expect(hint).toContainText('Chat with Claude Code here');
      await expect(hint.locator('a.split-hint-link')).toHaveAttribute('href', 'https://code.claude.com/docs/en/setup');
      await hint.locator('.split-hint-start').click();
      await expect(hint).toHaveCount(0);
      await expect.poll(claude.started, { timeout: 8000 }).toBe('started\n');
    } finally {
      await app.close();
      claude.restore();
    }
  });

  test('the help goes away by itself once claude runs in the terminal', async () => {
    const claude = standInClaude();
    const { app, win } = await launchApp();
    try {
      await navigateSidebarTo(win, tmp.dir);
      await clickTabAddItem(win, 'New Chat + Preview');
      const pane = win.locator('#tab-content .tab-pane.active');
      await expect(pane.locator('.split-hint')).toBeVisible();
      await pane.locator('.xterm').click();
      await win.keyboard.type('claude\n');
      await expect.poll(claude.started, { timeout: 8000 }).toBe('started\n');
      await expect(pane.locator('.split-hint')).toHaveCount(0, { timeout: 10000 });
    } finally {
      await app.close();
      claude.restore();
    }
  });

  test('dot-folders are hidden until View ▸ Show Hidden Files, which is remembered', async () => {
    fs.mkdirSync(path.join(tmp.dir, '.git'));
    fs.writeFileSync(path.join(tmp.dir, '.env'), 'X=1\n');
    const rows = w => w.locator('#file-list .file-row');
    const first = await launchApp();
    try {
      await navigateSidebarTo(first.win, tmp.dir);
      await expect(rows(first.win).filter({ hasText: 'hello.md' })).toHaveCount(1);
      await expect(rows(first.win).filter({ hasText: /^\s*\.(git|env)/ })).toHaveCount(0);

      await first.app.evaluate(({ Menu, BrowserWindow }) => {
        const item = Menu.getApplicationMenu().getMenuItemById('view-show-hidden');
        item.click(undefined, BrowserWindow.getAllWindows()[0]);   // a checkbox item toggles itself
      });
      await expect(rows(first.win).filter({ hasText: '.git' })).toHaveCount(1);
      await expect(rows(first.win).filter({ hasText: '.env' })).toHaveCount(1);
    } finally {
      await first.app.close();
    }
    const again = await launchApp({ userData: first.userData });
    try {
      expect(await again.app.evaluate(({ Menu }) => Menu.getApplicationMenu().getMenuItemById('view-show-hidden').checked)).toBe(true);
      await navigateSidebarTo(again.win, tmp.dir);
      await expect(rows(again.win).filter({ hasText: '.git' })).toHaveCount(1);
    } finally {
      await again.app.close();
    }
  });
});
