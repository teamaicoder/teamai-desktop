'use strict';

// Screenshots of the packaged app with a made-up project, for the guide and
// the download page. Run by .github/workflows/screenshots.yml on macOS.
// Usage: node take.js <app executable> <project folder> <out dir>

const { _electron: electron } = require('playwright');
const { execFileSync } = require('child_process');
const path = require('path');

const [exe, project, out] = process.argv.slice(2);
const wait = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const env = { ...process.env, SHELL: path.join(__dirname, 'demo-shell') };
  delete env.NODE_ENV;
  const app = await electron.launch({ executablePath: exe, args: [], env, timeout: 60000 });
  const win = await app.firstWindow();
  await new Promise(res => win.on('console', m => { if (m.text().includes('init() complete')) res(); }));
  // 1600x1000 where the screen allows, else as much of the screen as it has
  const b = await app.evaluate(({ BrowserWindow, screen }) => {
    const area = screen.getPrimaryDisplay().workArea;
    const w = BrowserWindow.getAllWindows()[0];
    const width = Math.min(1600, area.width), height = Math.min(1000, area.height);
    w.setBounds({ x: area.x, y: area.y, width, height });
    w.focus();
    return w.getBounds();
  });
  console.log('window', JSON.stringify(b));
  const shot = name => execFileSync('screencapture', ['-x', '-o', `-R${b.x},${b.y},${b.width},${b.height}`, path.join(out, `${name}.png`)]);
  await wait(1500);
  shot('01-first-launch');
  await win.locator('#project-switcher').click(); await wait(800);
  shot('02-projects-menu');
  await win.keyboard.press('Escape');
  await win.evaluate(p => window._testAddProjectFolder(p), project); await wait(2500);
  await win.locator('#file-list .file-row').filter({ hasText: 'README.md' }).click(); await wait(2000);
  await win.mouse.move(b.width - 60, b.height - 60);
  shot('03-project-open');
  await win.locator('#tab-bar .tab-add-btn').click(); await wait(800);
  shot('04-add-menu');
  await win.locator('.tab-add-menu:visible button:has-text("New Chat + Preview")').click(); await wait(2500);
  await win.locator('.tab-pane.active .xterm').click(); await wait(300);
  await win.keyboard.type('npm test\n', { delay: 30 }); await wait(4000);
  await win.keyboard.type('"$BROWSER" index.html\n', { delay: 30 }); await wait(4000);
  await win.mouse.move(b.width - 60, b.height - 8);
  shot('05-chat-preview');
  await app.close();
})().catch(e => { console.error(e); process.exit(1); });
