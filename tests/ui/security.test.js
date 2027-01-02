'use strict';

// The main window's security settings, and that file content shown in it can't
// run script or load frames. Fails if the sandbox is ever turned off.
// Run: npm run test:ui

const { test, expect } = require('@playwright/test');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { launchApp, navigateSidebarTo } = require('./helpers/app');

// A folder as a hostile repo might ship it: a README that tries every way of
// running script in the app's window, and the page it tries to frame.
function hostileRepo() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tac-hostile-'));
  fs.writeFileSync(path.join(dir, 'evil.js'),
    "try { parent.document.title = 'PWNED ' + typeof parent.api; } catch (e) { document.title = 'blocked'; }\n");
  fs.writeFileSync(path.join(dir, 'evil.html'), '<script src="evil.js"></script><p>evil</p>\n');
  const evilUrl = `file://${path.join(dir, 'evil.html')}`;
  fs.writeFileSync(path.join(dir, 'README.md'), [
    '# Project',
    '',
    `<iframe src="${evilUrl}"></iframe>`,
    `<object data="${evilUrl}"></object>`,
    `<embed src="${evilUrl}">`,
    '<img src="missing.png" onerror="document.title=\'PWNED img\'">',
    '<a href="javascript:document.title=\'PWNED link\'" id="project-switcher" name="api">click</a>',
    '<form action="https://example.com"><button>Go</button></form>',
    '<style>body { display: none }</style>',
    '<a href="&#1;javascript:document.title=\'PWNED ctl\'">ctl</a> <a href="java&#9;script:document.title=\'PWNED tab\'">tab</a>',
    '<svg onload="document.title=\'PWNED svg\'"><circle r="4"/></svg>',
    '<details open><summary>More</summary><p>Still <strong>shown</strong></p></details>',
    '',
    '- [x] a task',
    '',
    '[docs](docs/guide.md) and [site](https://example.com)',
    '',
  ].join('\n'));
  return { dir, evilUrl, cleanup: () => fs.rmSync(dir, { recursive: true, force: true }) };
}

test.describe('main window security', () => {
  let app, win;
  test.beforeEach(async () => { ({ app, win } = await launchApp()); });
  test.afterEach(async () => { await app.close(); });

  test('the main window is sandboxed, isolated and has no Node', async () => {
    const prefs = await app.evaluate(({ BrowserWindow }) => {
      const p = BrowserWindow.getAllWindows()[0].webContents.getLastWebPreferences();
      return { sandbox: p.sandbox, contextIsolation: p.contextIsolation, nodeIntegration: p.nodeIntegration,
        nodeIntegrationInSubFrames: p.nodeIntegrationInSubFrames, webviewTag: p.webviewTag };
    });
    expect(prefs).toEqual({ sandbox: true, contextIsolation: true, nodeIntegration: false,
      nodeIntegrationInSubFrames: false, webviewTag: false });
    const page = await win.evaluate(() => ({
      require: typeof require, process: typeof process, module: typeof module,
      apiKeys: Object.keys(window.api).length > 0,
    }));
    expect(page).toEqual({ require: 'undefined', process: 'undefined', module: 'undefined', apiKeys: true });
  });

  test('a hostile Markdown file runs nothing and frames nothing', async () => {
    const repo = hostileRepo();
    try {
      await navigateSidebarTo(win, repo.dir);
      await win.locator('#file-list .file-row').filter({ hasText: 'README.md' }).click();
      const body = win.locator('.markdown-body').first();
      await expect(body.locator('h1')).toHaveText('Project');
      await win.waitForTimeout(1500);

      expect(await win.title()).toBe('TeamAICoder');
      expect(win.frames().map(f => f.url())).not.toContain(repo.evilUrl);
      await expect(body.locator('iframe, object, embed, script, style, form, button, svg')).toHaveCount(0);
      expect(await body.evaluate(el => [...el.querySelectorAll('*')].some(n =>
        [...n.attributes].some(a => /^on/i.test(a.name) || a.name === 'id' || a.name === 'name' || a.name === 'style')))).toBe(false);
      expect(await body.evaluate(el => [...el.querySelectorAll('a[href]')].map(a => a.getAttribute('href'))
        .filter(h => /script:/i.test(h.replace(/[\u0000-\u0020\u007f]/g, ''))))).toEqual([]);

      // Ordinary Markdown still renders
      await expect(body.locator('details summary')).toHaveText('More');
      await expect(body.locator('details strong')).toHaveText('shown');
      await expect(body.locator('input[type="checkbox"][checked][disabled]')).toHaveCount(1);
      await expect(body.locator('a[href="https://example.com"]')).toHaveText('site');
      await expect(body.locator('a[href="docs/guide.md"]')).toHaveText('docs');
      // The app's own element wasn't shadowed
      await expect(win.locator('#project-switcher')).toHaveClass(/project-switcher/);
    } finally {
      repo.cleanup();
    }
  });

  test('a frame that slips past the filter still can\'t load in the main window', async () => {
    const repo = hostileRepo();
    try {
      await win.evaluate(url => {
        const f = document.createElement('iframe');
        f.id = 'injected';
        f.src = url;
        document.body.appendChild(f);
      }, repo.evilUrl);
      await win.waitForTimeout(1500);
      expect(await win.title()).toBe('TeamAICoder');
      expect(win.frames().map(f => f.url())).not.toContain(repo.evilUrl);
    } finally {
      repo.cleanup();
    }
  });

  test('no spell-check dictionary is downloaded from the web (Windows and Linux)', async () => {
    await win.evaluate(() => window.api.browserCreate({}));   // sets up the browser tabs' session
    const state = await app.evaluate(({ session }) => ({
      main: session.defaultSession.isSpellCheckerEnabled(),
      preview: session.fromPartition('persist:preview').isSpellCheckerEnabled(),
      platform: process.platform,
    }));
    if (state.platform !== 'darwin') expect([state.main, state.preview]).toEqual([false, false]);
  });

  test('a frame written into the page can\'t run scripts from the disk', async () => {
    const repo = hostileRepo();
    try {
      await win.evaluate(url => {
        const f = document.createElement('iframe');
        f.srcdoc = `<script src="${url}"></scr` + 'ipt>';
        document.body.appendChild(f);
      }, `file://${path.join(repo.dir, 'evil.js')}`);
      await win.waitForTimeout(1500);
      expect(await win.title()).toBe('TeamAICoder');
    } finally {
      repo.cleanup();
    }
  });

  test('the main window can\'t be navigated to a file (as dropping one onto it would)', async () => {
    const repo = hostileRepo();
    try {
      await win.evaluate(url => { location.href = url; }, repo.evilUrl).catch(() => {});
      await win.waitForTimeout(1500);
      const now = await app.evaluate(({ BrowserWindow }) => {
        const wc = BrowserWindow.getAllWindows()[0].webContents;
        return wc.executeJavaScript('[location.pathname, document.title]');
      });
      expect(now[0]).toMatch(/renderer\/index\.html$/);
      expect(now[1]).toBe('TeamAICoder');
    } finally {
      repo.cleanup();
    }
  });

  test('the main window opens no other windows: web links go to the system browser', async () => {
    const repo = hostileRepo();
    try {
      await app.evaluate(({ shell }) => {
        global.__opened = [];
        shell.openExternal = async url => { global.__opened.push(url); };
      });
      fs.writeFileSync(path.join(repo.dir, 'links.html'),
        `<p><a id="local" target="_blank" href="${repo.evilUrl}">local</a> <a id="web" target="_blank" href="https://example.com/">web</a></p>`);
      await navigateSidebarTo(win, repo.dir);
      await win.locator('#file-list .file-row').filter({ hasText: 'links.html' }).click();
      const linksUrl = `file://${path.join(repo.dir, 'links.html')}`;
      await expect.poll(() => win.frames().map(f => f.url())).toContain(linksUrl);
      const preview = win.frames().find(f => f.url() === linksUrl);
      await preview.locator('#local').click();
      await preview.locator('#web').click();
      await win.evaluate(url => window.open(url), repo.evilUrl);
      await win.waitForTimeout(1500);
      expect(await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().length)).toBe(1);
      expect(await win.title()).toBe('TeamAICoder');
      expect(await app.evaluate(() => global.__opened)).toEqual(['https://example.com/']);
    } finally {
      repo.cleanup();
    }
  });

  test('HTML files opened by the user still preview, without their scripts', async () => {
    const repo = hostileRepo();
    try {
      await navigateSidebarTo(win, repo.dir);
      await win.locator('#file-list .file-row').filter({ hasText: 'evil.html' }).click();
      const frame = win.locator('iframe.html-preview');
      await expect(frame).toHaveAttribute('sandbox', 'allow-same-origin allow-forms allow-popups');
      await expect.poll(() => win.frames().map(f => f.url())).toContain(repo.evilUrl);
      const preview = win.frames().find(f => f.url() === repo.evilUrl);
      await expect(preview.locator('p')).toHaveText('evil');
      await win.waitForTimeout(500);
      expect(await win.title()).toBe('TeamAICoder');
    } finally {
      repo.cleanup();
    }
  });

  // A local page opened in a browser tab (as a terminal tool might open one)
  async function runInBrowserTab(pageFile) {
    const id = await win.evaluate(async url => {
      const id = await window.api.browserCreate({});
      window.api.browserNavigate(id, url);
      return id;
    }, `file://${pageFile}`);
    let title = '';
    await expect.poll(async () => {
      title = await app.evaluate(({ webContents }, u) => {
        const wc = webContents.getAllWebContents().find(w => w.getURL() === u);
        return wc ? wc.getTitle() : '';
      }, `file://${pageFile}`);
      return title.startsWith('done');
    }, { timeout: 10000 }).toBe(true);
    await win.evaluate(i => window.api.browserDestroy(i), id);
    return JSON.parse(title.slice(5));
  }

  test('a local page in a browser tab reads files in its own folder only', async () => {
    const repo = hostileRepo();
    try {
      const docs = path.join(repo.dir, 'docs');
      fs.mkdirSync(docs);
      fs.writeFileSync(path.join(repo.dir, 'secret.txt'), 'SECRET');
      fs.writeFileSync(path.join(docs, '.env'), 'SECRET');
      fs.writeFileSync(path.join(docs, 'data.txt'), 'DATA');
      fs.writeFileSync(path.join(docs, 'page.js'), `
        const get = u => fetch(u).then(r => r.text()).catch(() => 'blocked');
        Promise.all([get('data.txt'), get('../secret.txt'), get('.env'), get('file:///etc/hostname')])
          .then(r => { document.title = 'done ' + JSON.stringify(r); });
      `);
      fs.writeFileSync(path.join(docs, 'page.html'), '<script src="page.js"></script>');
      const [own, above, hidden, system] = await runInBrowserTab(path.join(docs, 'page.html'));
      expect(own).toBe('DATA');
      expect([above, hidden, system]).toEqual(['blocked', 'blocked', 'blocked']);
    } finally {
      repo.cleanup();
    }
  });

  test('pages in a browser tab get no permissions without the app', async () => {
    const repo = hostileRepo();
    try {
      fs.writeFileSync(path.join(repo.dir, 'perm.js'), `
        Promise.all([
          Notification.requestPermission(),
          navigator.clipboard.readText().then(() => 'read', () => 'refused'),
          navigator.permissions.query({ name: 'geolocation' }).then(s => s.state),
        ]).then(r => { document.title = 'done ' + JSON.stringify(r); });
      `);
      fs.writeFileSync(path.join(repo.dir, 'perm.html'), '<script src="perm.js"></script>');
      const [notify, clip, geo] = await runInBrowserTab(path.join(repo.dir, 'perm.html'));
      expect(notify).toBe('denied');
      expect(clip).toBe('refused');
      expect(geo).not.toBe('granted');
    } finally {
      repo.cleanup();
    }
  });
});
