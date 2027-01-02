'use strict';

// Per-terminal resume: every terminal that was running Claude Code comes back
// in its own conversation, even two in one folder. A stand-in `claude` writes
// the per-process record Claude Code keeps (<config>/sessions/<pid>.json) and
// logs its arguments. Run: npm run test:ui

const fs = require('fs');
const os = require('os');
const path = require('path');
const { test, expect } = require('@playwright/test');
const { launchApp, clickTabAddItem, makeTempDir, navigateSidebarTo } = require('./helpers/app');

const savedBuildTabs = userData => {
  try { return JSON.parse(fs.readFileSync(path.join(userData, 'teamaicoder-preferences.json'), 'utf8')).session.sections.build.tabs; } catch { return []; }
};
const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/;

function standInClaude() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tac-resume-ui-'));
  const bin = path.join(tmp, 'bin');
  const config = path.join(tmp, 'claude-config');
  const log = path.join(tmp, 'calls.log');
  fs.mkdirSync(bin);
  fs.writeFileSync(path.join(bin, 'claude'), `#!/bin/sh
args="$*"
id=""
while [ $# -gt 0 ]; do case "$1" in --session-id|--resume) id="$2"; shift ;; esac; shift; done
[ -n "$id" ] || id=$(cat /proc/sys/kernel/random/uuid 2>/dev/null || uuidgen | tr 'A-Z' 'a-z')
mkdir -p "$CLAUDE_CONFIG_DIR/sessions"
printf '{"pid":%s,"sessionId":"%s","cwd":"%s"}' "$$" "$id" "$(pwd)" > "$CLAUDE_CONFIG_DIR/sessions/$$.json"
echo "args:$args id:$id" >> "${log}"
sleep 120
`, { mode: 0o755 });
  const saved = { PATH: process.env.PATH, SHELL: process.env.SHELL, CLAUDE_CONFIG_DIR: process.env.CLAUDE_CONFIG_DIR };
  process.env.PATH = `${bin}:${process.env.PATH}`;
  process.env.SHELL = '/bin/sh';
  process.env.CLAUDE_CONFIG_DIR = config;
  const calls = () => (fs.existsSync(log) ? fs.readFileSync(log, 'utf8').trim().split('\n').filter(Boolean) : []);
  const restore = () => {
    for (const [k, v] of Object.entries(saved)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; }
    fs.rmSync(tmp, { recursive: true, force: true });
  };
  return { calls, restore };
}

async function runInNewTerminal(win, text) {
  await clickTabAddItem(win, 'New Terminal');
  const pane = win.locator('#tab-content .tab-pane.active');
  await expect(pane.locator('.xterm')).toBeVisible();
  await pane.locator('.xterm').click();
  await win.keyboard.type(`${text}\n`);
}

test.describe('per-terminal resume', () => {
  let tmp, claude;
  test.beforeEach(() => { tmp = makeTempDir(); claude = standInClaude(); });
  test.afterEach(() => { claude.restore(); tmp.cleanup(); });

  test('two Claude terminals in one folder each come back in their own conversation', async () => {
    const first = await launchApp();
    let ids;
    try {
      await navigateSidebarTo(first.win, tmp.dir);
      await runInNewTerminal(first.win, 'claude');
      await expect.poll(() => claude.calls().length, { timeout: 8000 }).toBe(1);
      await runInNewTerminal(first.win, 'claude');
      await expect.poll(() => claude.calls().length, { timeout: 8000 }).toBe(2);
      ids = claude.calls().map(l => l.match(UUID)[0]);
      expect(new Set(ids).size).toBe(2);
      await expect.poll(() => savedBuildTabs(first.userData).length).toBe(2);
    } finally {
      await first.app.close();
    }
    const again = await launchApp({ userData: first.userData });
    try {
      await expect.poll(() => claude.calls().length, { timeout: 15000 }).toBe(4);
      const resumed = claude.calls().slice(2).map(l => l.match(/args:--resume (\S+)/)?.[1]).sort();
      expect(resumed).toEqual([...ids].sort());
    } finally {
      await again.app.close();
    }
  });

  test('Start Claude here names the conversation, and a relaunch resumes it', async () => {
    const first = await launchApp();
    let id;
    try {
      await navigateSidebarTo(first.win, tmp.dir);
      await clickTabAddItem(first.win, 'New Chat + Preview');
      await first.win.locator('#tab-content .tab-pane.active .split-hint-start').click();
      await expect.poll(() => claude.calls().length, { timeout: 8000 }).toBe(1);
      id = claude.calls()[0].match(/args:--session-id (\S+)/)?.[1];
      expect(id).toMatch(UUID);
      await expect.poll(() => savedBuildTabs(first.userData).map(t => t.type)).toEqual(['split']);
    } finally {
      await first.app.close();
    }
    const again = await launchApp({ userData: first.userData });
    try {
      await expect.poll(() => claude.calls().length, { timeout: 15000 }).toBe(2);
      expect(claude.calls()[1]).toContain(`args:--resume ${id}`);
    } finally {
      await again.app.close();
    }
  });
});
