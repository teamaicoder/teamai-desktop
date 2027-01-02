'use strict';

// UI tests for GitHub sign-in in the top bar, against a stub GitHub server
// (TAC_GITHUB_URL, TAC_GITHUB_API_URL). Test mode uses a stand-in for the
// keychain, so nothing reaches GitHub or the real keychain.
// Run: npm run test:ui

const { test, expect } = require('@playwright/test');
const http = require('http');
const fs = require('fs');
const path = require('path');
const { launchApp } = require('./helpers/app');

const TOKEN = 'gho_stubtoken0123456789';
const USER_CODE = 'WDJB-MJHT';
const VERIFY_URI = 'https://github.com/login/device';

// A stub of the three GitHub endpoints sign-in uses. `gh.approve()` plays the
// user entering the code; `gh.deny()` plays them cancelling on GitHub.
function startStub() {
  const gh = { approved: false, denied: false, revoked: false, requests: [] };
  const server = http.createServer((req, res) => {
    let body = '';
    req.on('data', c => { body += c; });
    req.on('end', () => {
      gh.requests.push({ method: req.method, url: req.url, body, auth: req.headers.authorization || '' });
      const json = (status, obj) => { res.writeHead(status, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(obj)); };
      if (req.method === 'POST' && req.url === '/login/device/code') {
        return json(200, { device_code: 'dev-code-1', user_code: USER_CODE, verification_uri: VERIFY_URI, expires_in: 900, interval: 1 });
      }
      if (req.method === 'POST' && req.url === '/login/oauth/access_token') {
        if (gh.denied) return json(200, { error: 'access_denied' });
        if (!gh.approved) return json(200, { error: 'authorization_pending' });
        return json(200, { access_token: TOKEN, token_type: 'bearer', scope: '' });
      }
      if (req.method === 'GET' && req.url === '/user') {
        if (gh.revoked || req.headers.authorization !== `Bearer ${TOKEN}`) return json(401, { message: 'Bad credentials' });
        return json(200, { login: 'octo-cat', name: 'Octo Cat', id: 1 });
      }
      json(404, { message: 'Not Found' });
    });
  });
  return new Promise(resolve => server.listen(0, '127.0.0.1', () => {
    const base = `http://127.0.0.1:${server.address().port}`;
    gh.env = { TAC_GITHUB_CLIENT_ID: 'Ov23liTestClient', TAC_GITHUB_URL: base, TAC_GITHUB_API_URL: base };
    gh.approve = () => { gh.approved = true; };
    gh.deny = () => { gh.denied = true; };
    gh.close = () => new Promise(r => server.close(r));
    resolve(gh);
  }));
}

// Record openExternal and clipboard writes in main instead of acting on them
async function stubShell(app) {
  await app.evaluate(({ shell, clipboard }) => {
    global.__opened = [];
    global.__copied = [];
    shell.openExternal = async url => { global.__opened.push(url); };
    clipboard.writeText = text => { global.__copied.push(text); };
  });
}

const button = win => win.locator('#github-account');
const panel = win => win.locator('#github-panel');

test.describe('GitHub sign-in', () => {
  let gh;
  let launched = [];

  test.beforeEach(async () => { gh = await startStub(); launched = []; });
  test.afterEach(async () => {
    for (const a of launched) await a.close().catch(() => {});
    await gh.close();
  });

  async function launch(opts = {}) {
    const r = await launchApp({ env: gh.env, ...opts });
    launched.push(r.app);
    await stubShell(r.app);
    return r;
  }

  async function signIn(win, app) {
    await button(win).click();
    await panel(win).locator('[data-gh="sign-in"]').click();
    await expect(panel(win).locator('.gh-code')).toHaveText(USER_CODE);
    await expect.poll(() => app.evaluate(() => global.__opened)).toEqual([VERIFY_URI]);
    gh.approve();
    await expect(button(win)).toHaveText('@octo-cat', { timeout: 10000 });
  }

  test('a build without a client ID still lets someone signed in from another build sign out', async () => {
    const first = await launch();
    await signIn(first.win, first.app);
    await first.app.close();
    const { win } = await launch({ userData: first.userData, env: { ...gh.env, TAC_GITHUB_CLIENT_ID: '' } });
    await expect(button(win)).toHaveText('@octo-cat', { timeout: 10000 });
    await button(win).click();
    await panel(win).locator('[data-gh="sign-out"]').click();
    // The button goes, and the panel closes with it rather than staying open off-screen
    await expect(button(win)).toBeHidden();
    await expect(panel(win)).toBeHidden();
  });

  test('without a client ID there is no sign-in button at all', async () => {
    const { app, win } = await launch({ env: { TAC_GITHUB_CLIENT_ID: '' } });
    await expect(win.locator('.nav-tab[data-section="build"]')).toBeVisible();
    await win.waitForTimeout(1000);
    await expect(button(win)).toBeHidden();
    expect(gh.requests).toHaveLength(0);
    expect(await app.evaluate(() => global.__opened)).toEqual([]);
  });

  test('sign in with a device code, see the account, and stay signed in after a relaunch', async () => {
    const { app, win, userData } = await launch();
    await expect(button(win)).toHaveText('Sign in to GitHub');
    await signIn(win, app);

    // The code was copied for pasting on GitHub's page, and no secret was sent
    expect(await app.evaluate(() => global.__copied)).toEqual([USER_CODE]);
    const codeReq = gh.requests.find(r => r.url === '/login/device/code');
    expect(new URLSearchParams(codeReq.body).get('client_id')).toBe('Ov23liTestClient');
    expect(codeReq.body).not.toContain('secret');

    // The panel shows the account once it's open
    await expect(panel(win)).toContainText('Signed in as octo-cat (Octo Cat)');

    // The token never reaches the page or the preferences
    const seen = await win.evaluate(() => document.documentElement.outerHTML + JSON.stringify(window.localStorage));
    expect(seen).not.toContain(TOKEN);
    const prefsFile = path.join(userData, 'prefs.json');
    if (fs.existsSync(prefsFile)) expect(fs.readFileSync(prefsFile, 'utf8')).not.toContain(TOKEN);
    expect(fs.existsSync(path.join(userData, 'github-token.bin'))).toBe(true);

    await app.close();
    launched = [];
    const again = await launch({ userData });
    await expect(button(again.win)).toHaveText('@octo-cat');
  });

  test('sign out forgets the token, offers GitHub\'s revoke page, and stays signed out', async () => {
    const { app, win, userData } = await launch();
    await signIn(win, app);
    await panel(win).locator('[data-gh="sign-out"]').click();
    await expect(button(win)).toHaveText('Sign in to GitHub');
    await expect(panel(win)).toContainText('Signed out.');
    expect(fs.existsSync(path.join(userData, 'github-token.bin'))).toBe(false);

    await panel(win).locator('[data-gh="revoke"]').click();
    await expect.poll(() => app.evaluate(() => global.__opened.at(-1)))
      .toBe('https://github.com/settings/connections/applications/Ov23liTestClient');

    await app.close();
    launched = [];
    const again = await launch({ userData });
    await expect(button(again.win)).toHaveText('Sign in to GitHub');
  });

  test('a token revoked on GitHub signs you out at the next launch', async () => {
    const { app, win, userData } = await launch();
    await signIn(win, app);
    await app.close();
    launched = [];

    gh.revoked = true;
    const again = await launch({ userData });
    await expect(button(again.win)).toHaveText('Sign in to GitHub');
    await button(again.win).click();
    await expect(panel(again.win)).toContainText('no longer accepts the saved sign-in');
    expect(fs.existsSync(path.join(userData, 'github-token.bin'))).toBe(false);
  });

  test('signing out while a code is waiting stops that sign-in from completing', async () => {
    const { app, win } = await launch();
    await button(win).click();
    await panel(win).locator('[data-gh="sign-in"]').click();
    await expect(panel(win).locator('.gh-code')).toHaveText(USER_CODE);
    await win.evaluate(() => window.api.githubSignOut());
    gh.approve();
    await win.waitForTimeout(3000);
    expect(await win.evaluate(() => window.api.githubStatus().then(s => s.signedIn))).toBe(false);
    await app.close();
  });

  test('cancelling while waiting stops asking GitHub', async () => {
    const { app, win } = await launch();
    await button(win).click();
    await panel(win).locator('[data-gh="sign-in"]').click();
    await expect(panel(win).locator('.gh-code')).toHaveText(USER_CODE);
    await panel(win).locator('[data-gh="cancel"]').click();
    await expect(panel(win).locator('[data-gh="sign-in"]')).toBeVisible();
    await expect(button(win)).toHaveText('Sign in to GitHub');
    // A poll may already be in flight; after that, no more
    await win.waitForTimeout(1500);
    const polls = gh.requests.filter(r => r.url === '/login/oauth/access_token').length;
    gh.approve();
    await win.waitForTimeout(2500);
    expect(gh.requests.filter(r => r.url === '/login/oauth/access_token').length).toBe(polls);
    await expect(button(win)).toHaveText('Sign in to GitHub');
    expect(await app.evaluate(() => global.__opened)).toEqual([VERIFY_URI]);
  });

  test('declining on GitHub shows why, and Sign in works again', async () => {
    const { win } = await launch();
    await button(win).click();
    await panel(win).locator('[data-gh="sign-in"]').click();
    await expect(panel(win).locator('.gh-code')).toHaveText(USER_CODE);
    gh.deny();
    await expect(panel(win)).toContainText('Sign-in was cancelled on GitHub.', { timeout: 10000 });
    await expect(panel(win).locator('[data-gh="sign-in"]')).toBeVisible();
  });
});
