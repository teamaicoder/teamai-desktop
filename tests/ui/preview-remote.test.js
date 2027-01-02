'use strict';

// An HTML file previewed in a file tab loads nothing from the web until the
// user presses Load remote content, for that preview only; a fresh preview is
// blocked again. A local stub site stands in for the web and counts requests.
// Run: npm run test:ui

const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const { test, expect } = require('@playwright/test');
const { launchApp, navigateSidebarTo } = require('./helpers/app');

const PIXEL = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');

function startSite() {
  const requests = [];
  const server = http.createServer((req, res) => {
    requests.push(req.url);
    if (req.url.endsWith('.css')) { res.writeHead(200, { 'Content-Type': 'text/css', 'Cache-Control': 'no-store' }); res.end('p { color: rgb(1, 2, 3); }'); return; }
    res.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': 'no-store' });
    res.end(PIXEL);
  });
  // Raw connections too: resource hints (preconnect) open one without a request
  let connections = 0;
  server.on('connection', () => { connections++; });
  return new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve({
    server, base: `http://127.0.0.1:${server.address().port}`, requests, connections: () => connections,
  })));
}

test('an HTML preview makes no web request until Load remote content is pressed', async () => {
  const site = await startSite();
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tac-remote-'));
  // Every way a page without scripts can ask for something from the web
  fs.writeFileSync(path.join(dir, 'page.html'), `<!doctype html>
<link rel="preconnect" href="${site.base}">
<link rel="dns-prefetch" href="${site.base}">
<link rel="prefetch" href="${site.base}/prefetch.png">
<link rel="preload" as="image" href="${site.base}/preload.png">
<link rel="stylesheet" href="${site.base}/style.css">
<style>
  @import url("${site.base}/import.css");
  @font-face { font-family: remote; src: url("${site.base}/font.woff2"); }
  body { font-family: remote; background: url("${site.base}/bg.png"); }
</style>
<p id="p">hello</p>
<div style="background-image: url('${site.base}/inline.png')">x</div>
<img id="i" src="${site.base}/beacon.png">
<img srcset="${site.base}/srcset.png 2x">
<picture><source srcset="${site.base}/source.png"><img src="pic.png"></picture>
<video poster="${site.base}/poster.png"></video>`);
  const { app, win } = await launchApp();
  try {
    await navigateSidebarTo(win, dir);
    await win.locator('#file-list .file-row').filter({ hasText: 'page.html' }).click();
    const pageUrl = `file://${path.join(dir, 'page.html')}`;
    await expect.poll(() => win.frames().some(f => f.url() === pageUrl)).toBe(true);
    const frame = () => win.frames().find(f => f.url() === pageUrl);
    await expect(frame().locator('#p')).toHaveText('hello');

    // Blocked, and said so beside the button
    const bar = win.locator('.tab-pane.active .remote-bar');
    await expect(bar).toBeVisible();
    await expect(bar).toContainText("lets the file's author see it was opened");
    await win.waitForTimeout(2000);
    expect(site.requests).toEqual([]);
    expect(site.connections()).toBe(0);

    // Loaded for this preview after the press
    await bar.locator('.remote-load').click();
    await expect.poll(() => site.requests.length).toBeGreaterThanOrEqual(2);
    await expect.poll(() => frame().locator('#i').evaluate(img => img.complete && img.naturalWidth)).toBe(1);
    await expect(bar).toBeHidden();

    // Not remembered: a fresh preview of the same file is blocked again,
    // after switching to the source and back, and after closing the tab
    let seen = site.requests.length;
    await win.locator('.tab-pane.active .toolbar-btn', { hasText: 'Source' }).click();
    await win.locator('.tab-pane.active .toolbar-btn', { hasText: 'Preview' }).click();
    await expect(win.locator('.tab-pane.active .remote-bar')).toBeVisible();
    await win.waitForTimeout(1500);
    expect(site.requests.length).toBe(seen);
    await win.locator('#tab-bar .tab-chip.active .tab-close').click();
    await win.locator('#file-list .file-row').filter({ hasText: 'page.html' }).click();
    await expect(win.locator('.tab-pane.active .remote-bar')).toBeVisible();
    await win.waitForTimeout(1500);
    expect(site.requests.length).toBe(seen);
  } finally {
    await app.close();
    site.server.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
