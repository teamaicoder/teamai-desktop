'use strict';

// Relative images in Markdown load from the file's own folder, as on GitHub,
// including folder names with spaces and #. Run: npm run test:ui

const { test, expect } = require('@playwright/test');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { launchApp, navigateSidebarTo } = require('./helpers/app');

const PIXEL = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');

test('relative images in a README show, from its own folder', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tac md img #1 '));
  fs.mkdirSync(path.join(dir, 'docs', 'img dir'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'docs', 'img dir', 'a.png'), PIXEL);
  fs.writeFileSync(path.join(dir, 'b.png'), PIXEL);
  fs.writeFileSync(path.join(dir, 'docs', 'guide.md'), '# Guide\n\n![a](img%20dir/a.png) ![b](../b.png) ![c](<img dir/a.png>)\n');
  const { app, win } = await launchApp();
  try {
    await navigateSidebarTo(win, path.join(dir, 'docs'));
    await win.locator('#file-list .file-row').filter({ hasText: 'guide.md' }).click();
    const imgs = win.locator('.markdown-body img');
    await expect(imgs).toHaveCount(3);
    await expect.poll(() => imgs.evaluateAll(list => list.map(i => i.complete && i.naturalWidth))).toEqual([1, 1, 1]);
  } finally {
    await app.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
