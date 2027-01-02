'use strict';

// A project folder whose path has spaces and unusual characters: files list,
// Markdown and HTML previews (with a local image) and a terminal there still
// work. Run: npm run test:ui

const { test, expect } = require('@playwright/test');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { pathToFileURL } = require('url');
const { launchApp, navigateSidebarTo, clickTabAddItem } = require('./helpers/app');

const PIXEL = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');

test('a folder named with spaces, accents, #, %, & and quotes opens and previews', async () => {
  const parent = fs.mkdtempSync(path.join(os.tmpdir(), 'tac odd '));
  const dir = path.join(parent, "My Project (ü) #1 & 50% O'Brien");
  fs.mkdirSync(path.join(dir, 'img dir'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'img dir', 'pixel #1.png'), PIXEL);
  // (An absolute file address: relative images in Markdown aren't resolved against the file's folder yet)
  fs.writeFileSync(path.join(dir, 'READ ME.md'), `# Odd path\n\n![pixel](${pathToFileURL(path.join(dir, 'img dir', 'pixel #1.png')).href})\n`);
  fs.writeFileSync(path.join(dir, 'page (1).html'), '<p id="p">page</p><img id="i" src="img%20dir/pixel%20%231.png">');
  const { app, win } = await launchApp();
  try {
    await navigateSidebarTo(win, dir);
    await expect(win.locator('#file-list .file-row').filter({ hasText: 'READ ME.md' })).toHaveCount(1);

    await win.locator('#file-list .file-row').filter({ hasText: 'READ ME.md' }).click();
    const body = win.locator('.markdown-body').first();
    await expect(body.locator('h1')).toHaveText('Odd path');
    await expect.poll(() => body.locator('img').evaluate(img => img.complete && img.naturalWidth)).toBe(1);

    await win.locator('#file-list .file-row').filter({ hasText: 'page (1).html' }).click();
    await expect.poll(() => win.frames().some(f => f.url().endsWith('page%20(1).html'))).toBe(true);
    const frame = win.frames().find(f => f.url().endsWith('page%20(1).html'));
    await expect(frame.locator('#p')).toHaveText('page');
    await expect.poll(() => frame.locator('#i').evaluate(img => img.complete && img.naturalWidth)).toBe(1);

    await clickTabAddItem(win, 'New Terminal');
    const pane = win.locator('#tab-content .tab-pane.active');
    await expect(pane.locator('.xterm')).toBeVisible();
    await pane.locator('.xterm').click();
    await win.keyboard.type('pwd > "$TMPDIR_MARK"\n'.replace('$TMPDIR_MARK', path.join(parent, 'cwd.txt')));
    // (compared as real paths: on macOS the temp folder is reached through a link)
    const cwdFile = path.join(parent, 'cwd.txt');
    await expect.poll(() => fs.existsSync(cwdFile) && fs.realpathSync(fs.readFileSync(cwdFile, 'utf8').trim())).toBe(fs.realpathSync(dir));
  } finally {
    await app.close();
    fs.rmSync(parent, { recursive: true, force: true });
  }
});
