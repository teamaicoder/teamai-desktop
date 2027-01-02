'use strict';

// UI tests for the new-version notice, against a stub releases API
// (TAC_UPDATE_URL). It's off by default; Help ▸ Check for New Versions turns it on.
// Run: npm run test:ui

const { test, expect } = require('@playwright/test');
const http = require('http');
const fs = require('fs');
const path = require('path');
const { launchApp } = require('./helpers/app');

function startStub() {
  const stub = { tag: 'v9.9.9', status: 200, hang: false, requests: [] };
  const server = http.createServer((req, res) => {
    stub.requests.push({ url: req.url, headers: req.headers });
    if (stub.hang) return;   // never answers
    res.writeHead(stub.status, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ tag_name: stub.tag, html_url: `https://github.com/teamaicoder/teamai-desktop/releases/tag/${stub.tag}`, draft: false, prerelease: false }));
  });
  return new Promise(resolve => server.listen(0, '127.0.0.1', () => {
    stub.url = `http://127.0.0.1:${server.address().port}/repos/teamaicoder/teamai-desktop/releases/latest`;
    stub.close = () => new Promise(r => { server.closeAllConnections?.(); server.close(r); });
    resolve(stub);
  }));
}

const note = win => win.locator('#update-note');
const stateFile = userData => path.join(userData, 'update-check.json');
const turnOn = app => app.evaluate(({ Menu }) => Menu.getApplicationMenu().getMenuItemById('update-check-auto').click());
const menuChecked = app => app.evaluate(({ Menu }) => Menu.getApplicationMenu().getMenuItemById('update-check-auto').checked);

test.describe('new-version notice', () => {
  let stub;
  let apps = [];
  test.beforeEach(async () => { stub = await startStub(); apps = []; });
  test.afterEach(async () => {
    for (const a of apps) await a.close().catch(() => {});
    await stub.close();
  });

  async function launch(opts = {}) {
    const r = await launchApp({ env: { TAC_UPDATE_URL: stub.url }, ...opts });
    apps.push(r.app);
    await r.app.evaluate(({ shell }) => {
      global.__opened = [];
      shell.openExternal = async url => { global.__opened.push(url); };
    });
    return r;
  }

  test('is off by default: no request, no notice, menu unticked', async () => {
    const { app, win } = await launch();
    await win.waitForTimeout(1500);
    expect(stub.requests).toHaveLength(0);
    await expect(note(win)).toBeHidden();
    expect(await menuChecked(app)).toBe(false);
  });

  test('turned on, a newer release shows a link to its page, sending nothing about the user', async () => {
    const { app, win } = await launch();
    // A cookie for the API's host in the default session must not be sent
    await app.evaluate(({ session }, url) => session.defaultSession.cookies.set({ url, name: 'sid', value: 'secret' }), stub.url);
    await turnOn(app);
    await expect(note(win)).toBeVisible();
    await expect(note(win)).toContainText('9.9.9 is out · Download');
    expect(await menuChecked(app)).toBe(true);

    expect(stub.requests).toHaveLength(1);
    const h = stub.requests[0].headers;
    expect(h.cookie).toBeUndefined();
    expect(h.authorization).toBeUndefined();
    expect(h['user-agent']).toBe('TeamAICoder');
    expect(stub.requests[0].url).toBe('/repos/teamaicoder/teamai-desktop/releases/latest');

    await win.locator('#update-note-link').click();
    await expect.poll(() => app.evaluate(() => global.__opened))
      .toEqual(['https://github.com/teamaicoder/teamai-desktop/releases/tag/v9.9.9']);
  });

  test('× hides it for that version, and a later version shows again', async () => {
    const { app, win, userData } = await launch();
    await turnOn(app);
    await expect(note(win)).toBeVisible();
    await win.locator('#update-note-close').click();
    await expect(note(win)).toBeHidden();
    expect(JSON.parse(fs.readFileSync(stateFile(userData), 'utf8')).dismissed).toBe('9.9.9');
    await app.close();
    apps = [];

    // Same version after a relaunch (allowed to check again): still hidden
    const s = JSON.parse(fs.readFileSync(stateFile(userData), 'utf8'));
    fs.writeFileSync(stateFile(userData), JSON.stringify({ ...s, lastAt: null }));
    const again = await launch({ userData });
    await expect.poll(() => stub.requests.length).toBe(2);
    await again.win.waitForTimeout(500);
    await expect(note(again.win)).toBeHidden();
    await again.app.close();
    apps = [];

    // A newer one shows
    fs.writeFileSync(stateFile(userData), JSON.stringify({ ...s, lastAt: null }));
    stub.tag = 'v9.9.10';
    const third = await launch({ userData });
    await expect(note(third.win)).toContainText('9.9.10 is out');
  });

  test('checks at most once a day', async () => {
    const { app, userData } = await launch();
    await turnOn(app);
    await expect.poll(() => stub.requests.length).toBe(1);
    await app.close();
    apps = [];
    const again = await launch({ userData });
    expect(await menuChecked(again.app)).toBe(true);
    await again.win.waitForTimeout(1500);
    expect(stub.requests).toHaveLength(1);
  });

  test('the same version, a server error, or no answer: silent, no console errors', async () => {
    for (const setup of [s => { s.tag = 'v0.0.1'; }, s => { s.status = 500; }, s => { s.hang = true; }]) {
      setup(stub);
      const { app, win } = await launch();
      const errors = [];
      win.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
      const before = stub.requests.length;
      await turnOn(app);
      await expect.poll(() => stub.requests.length).toBe(before + 1);
      await win.waitForTimeout(800);
      await expect(note(win)).toBeHidden();
      expect(errors.filter(e => !e.includes('[app] git:branch'))).toEqual([]);
      await app.close();
      apps = [];
      Object.assign(stub, { tag: 'v9.9.9', status: 200, hang: false });
    }
  });

  test('turning it off hides the notice and stops checks', async () => {
    const { app, win, userData } = await launch();
    await turnOn(app);
    await expect(note(win)).toBeVisible();
    await turnOn(app);   // a second click unticks it
    await expect(note(win)).toBeHidden();
    expect(await menuChecked(app)).toBe(false);
    await app.close();
    apps = [];
    const s = JSON.parse(fs.readFileSync(stateFile(userData), 'utf8'));
    expect(s.enabled).toBe(false);
    fs.writeFileSync(stateFile(userData), JSON.stringify({ ...s, lastAt: null }));
    const again = await launch({ userData });
    await again.win.waitForTimeout(1500);
    expect(stub.requests).toHaveLength(1);
  });
});
