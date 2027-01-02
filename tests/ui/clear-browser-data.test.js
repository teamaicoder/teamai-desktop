'use strict';

// View ▸ Clear Browser Data…: asks first, says what it clears, and clears only
// the browser tabs' shared session (made-up cookies and site data from a local
// stub site), not the Workbench tab's. Run: npm run test:ui

const http = require('http');
const { test, expect } = require('@playwright/test');
const { launchApp } = require('./helpers/app');

function startSite() {
  const server = http.createServer((req, res) => {
    // /plain sets nothing, so a reload after clearing shows what's left
    if (req.url === '/plain') { res.writeHead(200, { 'Content-Type': 'text/html' }); res.end('<!doctype html><title>Plain</title>'); return; }
    res.writeHead(200, { 'Content-Type': 'text/html', 'Set-Cookie': 'made_up_session=abc123; Path=/; Max-Age=3600' });
    res.end('<!doctype html><title>Stub site</title><script>localStorage.setItem("made_up_key", "value")</script><p>stub</p>');
  });
  return new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve({ server, url: `http://127.0.0.1:${server.address().port}/` })));
}

test.describe('Clear browser data', () => {
  let site;
  test.beforeAll(async () => { site = await startSite(); });
  test.afterAll(() => site.server.close());

  test('asks first; Cancel keeps everything; Clear empties the browser tabs but not the Workbench', async () => {
    const { app, win } = await launchApp();
    try {
      const plain = `${site.url}plain`;
      await win.evaluate(async ([url, then]) => {
        const id = await window.api.browserCreate({});
        await window.api.browserNavigate(id, url);
        await new Promise(r => setTimeout(r, 800));
        await window.api.browserNavigate(id, then);
      }, [site.url, plain]);
      const previewCookies = () => app.evaluate(({ session }) => session.fromPartition('persist:preview').cookies.get({}).then(c => c.map(x => x.name)));
      const storage = () => app.evaluate(async ({ webContents }, url) => {
        const wc = webContents.getAllWebContents().find(w => w.getURL() === url);
        return wc ? wc.executeJavaScript('localStorage.length') : -1;
      }, plain);
      await expect.poll(previewCookies).toEqual(['made_up_session']);
      await expect.poll(storage).toBe(1);
      await app.evaluate(({ session }, url) => session.fromPartition('persist:workbench').cookies.set({ url, name: 'made_up_workbench', value: 'keep' }), site.url);

      // Stand in for the question: record it, answer with the given button
      const answer = button => app.evaluate(({ dialog }, b) => {
        global.__asked = [];
        dialog.showMessageBox = async (_win, opts) => { global.__asked.push(opts); return { response: opts.buttons.length > 1 ? b : 0 }; };
      }, button);
      const clickMenu = () => app.evaluate(({ Menu, BrowserWindow }) =>
        Menu.getApplicationMenu().getMenuItemById('view-clear-browser-data').click(undefined, BrowserWindow.getAllWindows()[0]));

      await answer(1);   // Cancel
      await clickMenu();
      await expect.poll(() => app.evaluate(() => global.__asked.length)).toBe(1);
      const asked = await app.evaluate(() => global.__asked[0]);
      expect(asked.message).toBe('Clear browser data?');
      expect(asked.buttons).toEqual(['Clear Browser Data', 'Cancel']);
      expect(asked.cancelId).toBe(1);
      expect(asked.defaultId).toBe(1);
      for (const words of ['signs you out', 'cookies', 'local storage', 'cache', 'Not affected', 'Workbench tab']) expect(asked.detail).toContain(words);
      await win.waitForTimeout(500);
      expect(await previewCookies()).toEqual(['made_up_session']);

      await answer(0);   // Clear
      await clickMenu();
      await expect.poll(previewCookies).toEqual([]);
      await expect.poll(storage, { timeout: 10000 }).toBe(0);
      expect(await app.evaluate(({ session }) => session.fromPartition('persist:workbench').cookies.get({}).then(c => c.map(x => x.name)))).toEqual(['made_up_workbench']);
      await expect.poll(() => app.evaluate(() => global.__asked.map(a => a.message))).toEqual(['Clear browser data?', 'Browser data cleared.']);
    } finally {
      await app.close();
    }
  });
});
