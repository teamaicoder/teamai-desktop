'use strict';

const fs = require('fs');
const path = require('path');
const os = require('os');

const {
  listDir, readFile, writeFile,
  loadPrefs, savePrefs, normalizeWorkbenchUrl, normalizeSplitRatio,
  chromeUserAgent, windowOpenTarget,
  SIGN_IN_FIREFOX_UA, FIREFOX_SIGN_IN_URLS, signInRequestHeaders,
  parseFrontmatter, normalizeRepo, readPortfolio, originUrl, scanWorkspace,
  projectRoot, resolveProjects, mergeProjects, importProjects,
  projectFromFolder, addFolderProject,
  normalizeIssueBoards, normalizeIssuesApp,
  SECTION_FOLDER_CONVENTION, sectionStartFolders,
  APPS_FILE, parseAppsFile, resolveAppPath, appPathSpec, defaultApps, resolveApps, loadProjectApps, createAppsFile,
  previewOpenUrl, parseOpenRequest,
  normalizePageUrl, normalizeSectionHome, parseRenderedPage, shellQuote, fillProjectCommand, outputTail,
  PROMPT_MAX_CHARS, ACTION_PAYLOAD_MAX_BYTES,
  isAppUrl, parseAppUrl, cleanPrompt, claudeCommand, validateTerminalRequest, parseActionPayload,
  actionFollowup, lastLine, addInAppMarker, stripInAppMarker,
  gitBranch,
  shellArgs, ptySpawn, ptyWrite, ptyResize, ptyKill,
} = require('../main/handlers');
const {
  restorableUrl, serializeTab, serializeTabs, normalizeSession,
  claudeContinueKeys, applyPtyInfo, isClaudeCommand, parseLsofCwd,
} = require('../renderer/session');
const { normalizeOpenTarget, sendToApp } = require('../scripts/teamai-open.js');
const { normalizeBoardUrl, isGitHubProjectUrl, BOARD_URL_MAX } = require('../renderer/boards');

// ── Dependency smoke tests (catches the class of bug that broke the preload) ─
// These run in Node — same require() resolution the main/preload processes use.

describe('dependency smoke tests', () => {
  test('marked can be required and exports a parse function', () => {
    const { marked } = require('marked');
    expect(typeof marked).toBe('function');
    expect(typeof marked.parse).toBe('function');
  });

  test('marked.parse renders basic markdown to HTML without throwing', () => {
    const { marked } = require('marked');
    const html = marked.parse('# Hello\n\nWorld');
    expect(html).toContain('<h1>');
    expect(html).toContain('Hello');
    expect(html).toContain('World');
  });

  test('marked.parse accepts per-call options without throwing', () => {
    const { marked } = require('marked');
    // This is how main.js calls it — must not throw
    expect(() => marked.parse('line1\nline2', { breaks: true })).not.toThrow();
  });

  test('marked does NOT have setOptions (removed in v9+)', () => {
    // If setOptions exists and throws, it crashes the preload before
    // contextBridge.exposeInMainWorld runs, leaving window.api undefined.
    // Calling it must either not exist or not throw — we guard against both.
    const { marked } = require('marked');
    if (typeof marked.setOptions === 'function') {
      // If it still exists, calling it must not throw
      expect(() => marked.setOptions({ breaks: true })).not.toThrow();
    } else {
      // Expected in marked v9+: setOptions is gone
      expect(marked.setOptions).toBeUndefined();
    }
  });

  test('node-pty can be required', () => {
    expect(() => require('node-pty')).not.toThrow();
  });

  test('handlers module exports all expected functions', () => {
    const h = require('../main/handlers');
    const expected = ['listDir','readFile','writeFile','loadPrefs','savePrefs','gitBranch','ptySpawn','ptyWrite','ptyResize','ptyKill'];
    for (const fn of expected) {
      expect(typeof h[fn]).toBe('function');
    }
  });

  test('preload.js has no top-level require that throws', () => {
    // Simulate the requires the preload performs (minus electron, which isn't available in Jest)
    expect(() => require('path')).not.toThrow();
    expect(() => require('os')).not.toThrow();
    expect(() => require('marked')).not.toThrow();
  });

  test('the main window is sandboxed, and its preload loads nothing but electron', () => {
    // A sandboxed preload can't require Node modules, so it must stay IPC-only.
    // tests/ui/security.test.js checks the live window's settings too.
    const mainSrc = fs.readFileSync(path.join(__dirname, '..', 'main.js'), 'utf8');
    expect(mainSrc).not.toMatch(/sandbox\s*:\s*false/);
    expect(mainSrc).toMatch(/contextIsolation\s*:\s*true/);
    expect(mainSrc).not.toMatch(/nodeIntegration\s*:\s*true/);
    const preload = fs.readFileSync(path.join(__dirname, '..', 'preload.js'), 'utf8');
    const requires = [...preload.matchAll(/require\(\s*['"]([^'"]+)['"]\s*\)/g)].map(m => m[1]);
    expect(requires).toEqual(['electron']);
  });
});

// ── Temp dir helpers ──────────────────────────────────────────────────────────

function mkTmp() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'taic-test-'));
}

function rmTmp(dir) {
  fs.rmSync(dir, { recursive: true, force: true });
}

// ── listDir ───────────────────────────────────────────────────────────────────

describe('listDir', () => {
  let tmp;
  beforeEach(() => { tmp = mkTmp(); });
  afterEach(() => rmTmp(tmp));

  test('returns [] for a non-existent path', () => {
    expect(listDir(path.join(tmp, 'no-such-dir'))).toEqual([]);
  });

  test('returns [] for an empty directory', () => {
    expect(listDir(tmp)).toEqual([]);
  });

  test('each entry has name, path, and isDir fields', () => {
    fs.writeFileSync(path.join(tmp, 'file.txt'), '');
    const [entry] = listDir(tmp);
    expect(entry).toMatchObject({ name: 'file.txt', isDir: false });
    expect(entry.path).toBe(path.join(tmp, 'file.txt'));
  });

  test('directories sort before files', () => {
    fs.writeFileSync(path.join(tmp, 'aaa.txt'), '');
    fs.mkdirSync(path.join(tmp, 'zzz-dir'));
    const entries = listDir(tmp);
    expect(entries[0].isDir).toBe(true);
    expect(entries[1].isDir).toBe(false);
  });

  test('entries within the same type are sorted case-insensitively', () => {
    fs.writeFileSync(path.join(tmp, 'Zebra.txt'), '');
    fs.writeFileSync(path.join(tmp, 'apple.txt'), '');
    fs.writeFileSync(path.join(tmp, 'Mango.txt'), '');
    const names = listDir(tmp).map(e => e.name);
    expect(names).toEqual(['apple.txt', 'Mango.txt', 'Zebra.txt']);
  });

  test('directories sort among themselves alphabetically', () => {
    fs.mkdirSync(path.join(tmp, 'beta'));
    fs.mkdirSync(path.join(tmp, 'alpha'));
    const dirs = listDir(tmp).filter(e => e.isDir).map(e => e.name);
    expect(dirs).toEqual(['alpha', 'beta']);
  });

  test('returns [] when path is unreadable (permission error)', () => {
    // Make a dir unreadable
    const locked = path.join(tmp, 'locked');
    fs.mkdirSync(locked);
    fs.chmodSync(locked, 0o000);
    expect(listDir(locked)).toEqual([]);
    fs.chmodSync(locked, 0o755); // restore so cleanup works
  });
});

// ── readFile ──────────────────────────────────────────────────────────────────

describe('readFile', () => {
  let tmp;
  beforeEach(() => { tmp = mkTmp(); });
  afterEach(() => rmTmp(tmp));

  test('reads file content correctly', () => {
    const p = path.join(tmp, 'hello.txt');
    fs.writeFileSync(p, 'hello world');
    expect(readFile(p)).toBe('hello world');
  });

  test('reads UTF-8 content (emoji, unicode)', () => {
    const p = path.join(tmp, 'unicode.txt');
    fs.writeFileSync(p, '日本語 🎉', 'utf8');
    expect(readFile(p)).toBe('日本語 🎉');
  });

  test('reads an empty file as empty string', () => {
    const p = path.join(tmp, 'empty.txt');
    fs.writeFileSync(p, '');
    expect(readFile(p)).toBe('');
  });

  test('throws for non-existent file', () => {
    expect(() => readFile(path.join(tmp, 'missing.txt'))).toThrow();
  });
});

// ── writeFile ─────────────────────────────────────────────────────────────────

describe('writeFile', () => {
  let tmp;
  beforeEach(() => { tmp = mkTmp(); });
  afterEach(() => rmTmp(tmp));

  test('creates a new file with the given content', () => {
    const p = path.join(tmp, 'new.txt');
    writeFile(p, 'created');
    expect(fs.readFileSync(p, 'utf8')).toBe('created');
  });

  test('overwrites an existing file', () => {
    const p = path.join(tmp, 'existing.txt');
    fs.writeFileSync(p, 'old');
    writeFile(p, 'new');
    expect(fs.readFileSync(p, 'utf8')).toBe('new');
  });

  test('write then read round-trips correctly', () => {
    const p = path.join(tmp, 'rt.md');
    const content = '# Heading\n\nSome **bold** text.\n';
    writeFile(p, content);
    expect(readFile(p)).toBe(content);
  });
});

// ── normalizeWorkbenchUrl ─────────────────────────────────────────────────────

describe('normalizeWorkbenchUrl', () => {
  test('accepts http and https URLs and normalises them', () => {
    expect(normalizeWorkbenchUrl('https://workbench.example.com')).toBe('https://workbench.example.com/');
    expect(normalizeWorkbenchUrl('  http://localhost:8080/board  ')).toBe('http://localhost:8080/board');
  });

  test('rejects other schemes', () => {
    for (const url of ['file:///etc/passwd', 'javascript:alert(1)', 'ftp://example.com', 'data:text/html,hi']) {
      expect(normalizeWorkbenchUrl(url)).toBeNull();
    }
  });

  test('rejects empty, malformed and non-string values', () => {
    for (const url of ['', '   ', 'not a url', null, undefined, 42, {}]) {
      expect(normalizeWorkbenchUrl(url)).toBeNull();
    }
  });
});

// ── normalizeSplitRatio ───────────────────────────────────────────────────────

describe('normalizeSplitRatio', () => {
  test('keeps a ratio inside the allowed range', () => {
    expect(normalizeSplitRatio(0.5)).toBe(0.5);
    expect(normalizeSplitRatio(0.3)).toBe(0.3);
  });

  test('clamps ratios outside the range', () => {
    expect(normalizeSplitRatio(0)).toBe(0.15);
    expect(normalizeSplitRatio(-2)).toBe(0.15);
    expect(normalizeSplitRatio(0.99)).toBe(0.85);
  });

  test('falls back to the default for missing or invalid values', () => {
    for (const v of [undefined, null, '0.5', NaN, Infinity, {}]) {
      expect(normalizeSplitRatio(v)).toBe(0.4);
    }
  });
});

// ── signInRequestHeaders ──────────────────────────────────────────────────────

describe('signInRequestHeaders', () => {
  test('swaps the user agent for Firefox and drops client hints', () => {
    const out = signInRequestHeaders({
      'User-Agent': 'Mozilla/5.0 Chrome/140.0.0.0 Safari/537.36',
      'sec-ch-ua': '"Chromium";v="140"',
      'Sec-CH-UA-Mobile': '?0',
      'sec-ch-ua-platform': '"macOS"',
      Accept: 'text/html',
      Cookie: 'a=1',
    });
    expect(out).toEqual({ Accept: 'text/html', Cookie: 'a=1', 'User-Agent': SIGN_IN_FIREFOX_UA });
  });

  test('handles missing headers', () => {
    expect(signInRequestHeaders()).toEqual({ 'User-Agent': SIGN_IN_FIREFOX_UA });
  });

  test('covers only Google sign-in', () => {
    expect(FIREFOX_SIGN_IN_URLS).toEqual(['https://accounts.google.com/*']);
  });

  test('the preview preload uses the same Firefox user agent', () => {
    const preload = fs.readFileSync(path.join(__dirname, '..', 'main', 'preview-preload.js'), 'utf8');
    expect(preload).toContain(`'${SIGN_IN_FIREFOX_UA}'`);
    expect(preload).toContain("'accounts.google.com'");
  });
});

// ── chromeUserAgent ───────────────────────────────────────────────────────────

describe('chromeUserAgent', () => {
  const ELECTRON_UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) ' +
    'teamaicoder/1.0.0 Chrome/136.0.7103.48 Electron/44.0.0 Safari/537.36';

  test('removes the Electron and app tokens and keeps the Chrome ones', () => {
    expect(chromeUserAgent(ELECTRON_UA)).toBe(
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) ' +
      'Chrome/136.0.7103.48 Safari/537.36');
  });

  test('leaves a plain Chrome user agent unchanged', () => {
    const chrome = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36';
    expect(chromeUserAgent(chrome)).toBe(chrome);
  });

  test('matches the app token case-insensitively', () => {
    expect(chromeUserAgent('A TeamAICoder/2.1 B')).toBe('A B');
  });
});

// ── windowOpenTarget ──────────────────────────────────────────────────────────

describe('windowOpenTarget', () => {
  test('script popups with window features open as child windows', () => {
    expect(windowOpenTarget({ disposition: 'new-window', features: 'width=500,height=600' })).toBe('popup');
    expect(windowOpenTarget({ disposition: 'foreground-tab', features: 'width=500' })).toBe('popup');
  });

  test('links that ask for a new tab open as a preview tab', () => {
    expect(windowOpenTarget({ disposition: 'foreground-tab', features: '' })).toBe('tab');
    expect(windowOpenTarget({ disposition: 'background-tab' })).toBe('tab');
  });

  test('anything else opens as a child window', () => {
    expect(windowOpenTarget({ disposition: 'other' })).toBe('popup');
    expect(windowOpenTarget()).toBe('popup');
  });
});

// ── loadPrefs ─────────────────────────────────────────────────────────────────

// Project fields every loaded prefs object has
// (and the default saved session)
const NO_PROJECTS = {
  projects: [], activeProject: null, portfolioDir: null, workspaceRoot: null,
  session: normalizeSession(null), restoreClaude: true, showHidden: false, sectionHome: {}, issueBoards: {}, issuesApp: {},
};

describe('loadPrefs', () => {
  let tmp;
  beforeEach(() => { tmp = mkTmp(); });
  afterEach(() => rmTmp(tmp));

  test('returns defaults when file does not exist', () => {
    const p = path.join(tmp, 'prefs.json');
    expect(loadPrefs(p)).toEqual({ starredFolders: [], lastOpenFolder: null, sectionFolders: {}, workbenchUrl: null, splitRatio: 0.4, ...NO_PROJECTS });
  });

  test('parses starredFolders and lastOpenFolder correctly', () => {
    const p = path.join(tmp, 'prefs.json');
    fs.writeFileSync(p, JSON.stringify({ starredFolders: ['/a', '/b'], lastOpenFolder: '/a' }));
    expect(loadPrefs(p)).toEqual({ starredFolders: ['/a', '/b'], lastOpenFolder: '/a', sectionFolders: { ideas: {} }, workbenchUrl: null, splitRatio: 0.4, ...NO_PROJECTS });
  });

  test('returns defaults for corrupt JSON', () => {
    const p = path.join(tmp, 'prefs.json');
    fs.writeFileSync(p, 'not valid json {{{{');
    expect(loadPrefs(p)).toEqual({ starredFolders: [], lastOpenFolder: null, sectionFolders: {}, workbenchUrl: null, splitRatio: 0.4, ...NO_PROJECTS });
  });

  test('returns defaults for an empty file', () => {
    const p = path.join(tmp, 'prefs.json');
    fs.writeFileSync(p, '');
    expect(loadPrefs(p)).toEqual({ starredFolders: [], lastOpenFolder: null, sectionFolders: {}, workbenchUrl: null, splitRatio: 0.4, ...NO_PROJECTS });
  });

  test('keeps a valid workbenchUrl and drops an invalid one', () => {
    const p = path.join(tmp, 'prefs.json');
    fs.writeFileSync(p, JSON.stringify({ workbenchUrl: 'https://wb.example.com' }));
    expect(loadPrefs(p).workbenchUrl).toBe('https://wb.example.com/');
    fs.writeFileSync(p, JSON.stringify({ workbenchUrl: 'file:///etc/passwd' }));
    expect(loadPrefs(p).workbenchUrl).toBeNull();
  });

  test('keeps a saved split ratio and clamps an out-of-range one', () => {
    const p = path.join(tmp, 'prefs.json');
    fs.writeFileSync(p, JSON.stringify({ splitRatio: 0.55 }));
    expect(loadPrefs(p).splitRatio).toBe(0.55);
    fs.writeFileSync(p, JSON.stringify({ splitRatio: 3 }));
    expect(loadPrefs(p).splitRatio).toBe(0.85);
  });

  test('coerces missing starredFolders to []', () => {
    const p = path.join(tmp, 'prefs.json');
    fs.writeFileSync(p, JSON.stringify({ lastOpenFolder: '/home' }));
    expect(loadPrefs(p).starredFolders).toEqual([]);
  });

  test('coerces missing lastOpenFolder to null', () => {
    const p = path.join(tmp, 'prefs.json');
    fs.writeFileSync(p, JSON.stringify({ starredFolders: [] }));
    expect(loadPrefs(p).lastOpenFolder).toBeNull();
  });
});

// ── savePrefs ─────────────────────────────────────────────────────────────────

describe('savePrefs', () => {
  test('the file is readable by this user only', () => {
    const tmp = mkTmp();
    try {
      const p = path.join(tmp, 'prefs.json');
      fs.writeFileSync(p, '{}', { mode: 0o644 });
      savePrefs(p, { starredFolders: [], lastOpenFolder: null });
      expect(fs.statSync(p).mode & 0o777).toBe(0o600);
    } finally {
      rmTmp(tmp);
    }
  });

  let tmp;
  beforeEach(() => { tmp = mkTmp(); });
  afterEach(() => rmTmp(tmp));

  test('writes valid JSON to the given path', () => {
    const p = path.join(tmp, 'prefs.json');
    const data = { starredFolders: ['/x'], lastOpenFolder: '/x' };
    savePrefs(p, data);
    expect(JSON.parse(fs.readFileSync(p, 'utf8'))).toEqual(data);
  });

  test('creates intermediate directories if needed', () => {
    const p = path.join(tmp, 'nested', 'deep', 'prefs.json');
    savePrefs(p, { starredFolders: [], lastOpenFolder: null });
    expect(fs.existsSync(p)).toBe(true);
  });

  test('save then load round-trips correctly', () => {
    const p = path.join(tmp, 'prefs.json');
    const data = { starredFolders: ['/a', '/b'], lastOpenFolder: '/b' };
    savePrefs(p, data);
    expect(loadPrefs(p)).toEqual({ ...data, sectionFolders: { ideas: {} }, workbenchUrl: null, splitRatio: 0.4, ...NO_PROJECTS });
  });

  test('overwrites previous prefs on second save', () => {
    const p = path.join(tmp, 'prefs.json');
    savePrefs(p, { starredFolders: ['/old'], lastOpenFolder: '/old' });
    savePrefs(p, { starredFolders: [], lastOpenFolder: '/new' });
    expect(loadPrefs(p)).toEqual({ starredFolders: [], lastOpenFolder: '/new', sectionFolders: { ideas: {} }, workbenchUrl: null, splitRatio: 0.4, ...NO_PROJECTS });
  });
});

// ── gitBranch ─────────────────────────────────────────────────────────────────

describe('gitBranch', () => {
  test('a folder name is never run as a shell command', async () => {
    const tmp = mkTmp();
    try {
      // Runs in the test's cwd if it is ever passed to a shell
      const evil = path.join(tmp, '$(touch ran)"; touch ran2; "`touch ran3`');
      fs.mkdirSync(evil);
      expect(await gitBranch(evil)).toBeNull();
      await new Promise(r => setTimeout(r, 200));
      for (const f of ['ran', 'ran2', 'ran3']) {
        expect(fs.existsSync(path.join(tmp, f))).toBe(false);
        expect(fs.existsSync(path.join(process.cwd(), f))).toBe(false);
      }
    } finally {
      rmTmp(tmp);
    }
  });

  test('returns null for a non-existent directory', async () => {
    expect(await gitBranch('/no/such/path/ever')).toBeNull();
  });

  test('returns null for a directory with no git repo', async () => {
    const tmp = mkTmp();
    try {
      expect(await gitBranch(tmp)).toBeNull();
    } finally {
      rmTmp(tmp);
    }
  });

  test('returns the branch name for a git repo', async () => {
    const tmp = mkTmp();
    try {
      // Init a real git repo with a commit so HEAD resolves
      const { execSync } = require('child_process');
      execSync('git init', { cwd: tmp, stdio: 'pipe' });
      execSync('git commit --allow-empty -m "init"', {
        cwd: tmp,
        stdio: 'pipe',
        env: { ...process.env, GIT_AUTHOR_NAME: 'test', GIT_AUTHOR_EMAIL: 'test@test.com',
               GIT_COMMITTER_NAME: 'test', GIT_COMMITTER_EMAIL: 'test@test.com' },
      });
      const branch = await gitBranch(tmp);
      expect(typeof branch).toBe('string');
      expect(branch.length).toBeGreaterThan(0);
    } finally {
      rmTmp(tmp);
    }
  });
});

// ── PTY handlers ──────────────────────────────────────────────────────────────

describe('PTY handlers', () => {
  let nodePty;
  try { nodePty = require('node-pty'); } catch { }

  // Skip PTY tests when node-pty native module is not compiled for this environment (e.g. CI)
  const maybeTest = nodePty ? test : test.skip;

  test('the terminal shell is a login shell on macOS only', () => {
    expect(shellArgs('/bin/zsh', 'darwin')).toEqual(['-l']);
    expect(shellArgs('/opt/homebrew/bin/fish', 'darwin')).toEqual(['-l']);
    expect(shellArgs('/bin/zsh', 'linux')).toEqual([]);
    expect(shellArgs('/usr/local/bin/nu', 'darwin')).toEqual([]);
  });

  test('ptySpawn starts a login shell on macOS and a plain one elsewhere', () => {
    const calls = [];
    const fake = { spawn: (file, args) => { calls.push(args); return { onData() {}, onExit() {} }; } };
    ptySpawn(fake, new Map(), 1, { cwd: os.homedir(), platform: 'darwin' }, () => {}, () => {});
    ptySpawn(fake, new Map(), 2, { cwd: os.homedir(), platform: 'linux' }, () => {}, () => {});
    const shell = process.env.SHELL || '/bin/bash';
    expect(calls).toEqual([shellArgs(shell, 'darwin'), []]);
    if (/\/(zsh|bash|sh)$/.test(shell)) expect(calls[0]).toEqual(['-l']);
  });

  test('ptySpawn throws when nodePty is null', () => {
    expect(() => ptySpawn(null, new Map(), 1, { cwd: os.homedir() }, () => {}, () => {}))
      .toThrow('node-pty is not installed');
  });

  maybeTest('ptySpawn returns a string id and adds to ptys map', () => {
    const ptys = new Map();
    const id = ptySpawn(nodePty, ptys, 1, { cwd: os.homedir() }, () => {}, () => {});
    expect(typeof id).toBe('string');
    expect(ptys.has(id)).toBe(true);
    ptyKill(ptys, id);
  });

  maybeTest('ptySpawn uses the provided sequence number as id', () => {
    const ptys = new Map();
    const id = ptySpawn(nodePty, ptys, 42, { cwd: os.homedir() }, () => {}, () => {});
    expect(id).toBe('42');
    ptyKill(ptys, id);
  });

  maybeTest('multiple spawns produce unique ids', () => {
    const ptys = new Map();
    const id1 = ptySpawn(nodePty, ptys, 1, { cwd: os.homedir() }, () => {}, () => {});
    const id2 = ptySpawn(nodePty, ptys, 2, { cwd: os.homedir() }, () => {}, () => {});
    expect(id1).not.toBe(id2);
    expect(ptys.size).toBe(2);
    ptyKill(ptys, id1);
    ptyKill(ptys, id2);
  });

  maybeTest('ptyKill removes the pty from the map', () => {
    const ptys = new Map();
    const id = ptySpawn(nodePty, ptys, 1, { cwd: os.homedir() }, () => {}, () => {});
    expect(ptys.has(id)).toBe(true);
    ptyKill(ptys, id);
    expect(ptys.has(id)).toBe(false);
  });

  maybeTest('ptyKill on an unknown id does not throw', () => {
    const ptys = new Map();
    expect(() => ptyKill(ptys, 'no-such-id')).not.toThrow();
  });

  maybeTest('ptyWrite on an unknown id does not throw', () => {
    const ptys = new Map();
    expect(() => ptyWrite(ptys, 'ghost', 'data')).not.toThrow();
  });

  maybeTest('ptyResize on an unknown id does not throw', () => {
    const ptys = new Map();
    expect(() => ptyResize(ptys, 'ghost', 120, 40)).not.toThrow();
  });

  maybeTest('ptyWrite sends data that the shell echoes back', done => {
    const ptys = new Map();
    const received = [];

    const id = ptySpawn(
      nodePty, ptys, 1, { cwd: os.homedir() },
      (_id, data) => {
        received.push(data);
        if (received.join('').includes('taic-ping')) {
          ptyKill(ptys, id);
          done();
        }
      },
      () => {},
    );

    // Give the shell a moment to emit its prompt before writing
    setTimeout(() => ptyWrite(ptys, id, 'echo taic-ping\n'), 200);
  }, 8000);

  maybeTest('ptyResize changes terminal dimensions', () => {
    const ptys = new Map();
    const id = ptySpawn(nodePty, ptys, 1, { cwd: os.homedir() }, () => {}, () => {});
    // Should not throw with various sizes
    expect(() => ptyResize(ptys, id, 220, 50)).not.toThrow();
    expect(() => ptyResize(ptys, id, 80, 24)).not.toThrow();
    ptyKill(ptys, id);
  });

  maybeTest('onExit callback fires and id is removed from map after kill', done => {
    const ptys = new Map();
    const id = ptySpawn(
      nodePty, ptys, 1, { cwd: os.homedir() },
      () => {},
      exitId => {
        expect(exitId).toBe(id);
        expect(ptys.has(id)).toBe(false);
        done();
      },
    );
    setTimeout(() => ptyKill(ptys, id), 200);
  }, 5000);
});

// ── Projects ──────────────────────────────────────────────────────────────────

// A checkout whose origin remote points at owner/name
function makeCheckout(dir, remote) {
  fs.mkdirSync(path.join(dir, '.git'), { recursive: true });
  fs.writeFileSync(path.join(dir, '.git', 'config'),
    `[core]\n\tbare = false\n[remote "origin"]\n\turl = ${remote}\n\tfetch = +refs/heads/*:refs/remotes/origin/*\n`);
}

function writeProject(dir, name, frontmatter) {
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, name), `---\n${frontmatter}\n---\n\n# Notes\n`);
}

describe('parseFrontmatter', () => {
  test('reads scalars and lists, stripping comments only from repo lines', () => {
    const fm = parseFrontmatter([
      '---',
      'slug: alpha',
      'title: "Alpha App"',
      'phase: build',
      'repos:',
      '  - github.com/example-org/alpha-app  # PUBLIC — the app',
      '  - github.com/example-org/alpha-infra# PRIVATE',
      'readiness:',
      '  vision: done',
      'blockers:',
      '  - Waiting on issue #12',
      '---',
      'body',
    ].join('\n'));
    expect(fm.slug).toBe('alpha');
    expect(fm.title).toBe('Alpha App');
    expect(fm.repos).toEqual(['github.com/example-org/alpha-app', 'github.com/example-org/alpha-infra']);
    expect(fm.blockers).toEqual(['Waiting on issue #12']);
  });

  test('returns {} without frontmatter', () => {
    expect(parseFrontmatter('# Just a heading')).toEqual({});
  });
});

describe('normalizeRepo', () => {
  test.each([
    ['github.com/example-org/alpha', 'example-org/alpha'],
    ['example-org/alpha', 'example-org/alpha'],
    ['https://github.com/example-org/alpha.git', 'example-org/alpha'],
    ['git@github.com:example-org/alpha.git', 'example-org/alpha'],
    ['ssh://git@github.com/example-org/alpha', 'example-org/alpha'],
    ['github.com/example-org/alpha/', 'example-org/alpha'],
  ])('%s → %s', (input, expected) => {
    expect(normalizeRepo(input)).toBe(expected);
  });

  test.each([
    'The pinout is a provisional guess from photos',
    'github.com/example-org/a, b, c',
    'github.com/example-org',
    '',
    null,
  ])('rejects %p', input => {
    expect(normalizeRepo(input)).toBeNull();
  });
});

describe('readPortfolio', () => {
  let dir;
  beforeEach(() => { dir = fs.mkdtempSync(path.join(os.tmpdir(), 'portfolio-')); });
  afterEach(() => fs.rmSync(dir, { recursive: true, force: true }));

  test('reads project files from portfolio/ and skips the README and prose repo lines', () => {
    const folder = path.join(dir, 'portfolio');
    writeProject(folder, 'alpha.md', 'slug: alpha\ntitle: Alpha\none_liner: The first one\nphase: build\nhealth: green\nrepos:\n  - github.com/example-org/alpha-app\n  - Mechanicals came from photos, not a scan');
    writeProject(folder, 'beta.md', 'title: Beta\nhealth: amber\nrepos:\n  - example-org/beta');
    fs.writeFileSync(path.join(folder, 'README.md'), '# Portfolio\n');
    const projects = readPortfolio(dir);
    expect(projects).toEqual([
      { slug: 'alpha', title: 'Alpha', oneLiner: 'The first one', phase: 'build', health: 'green', oss: '', repos: ['example-org/alpha-app'] },
      { slug: 'beta', title: 'Beta', oneLiner: '', phase: '', health: 'amber', oss: '', repos: ['example-org/beta'] },
    ]);
  });

  test('accepts the portfolio folder itself', () => {
    writeProject(dir, 'gamma.md', 'slug: gamma\ntitle: Gamma\nrepos:\n  - example-org/gamma');
    expect(readPortfolio(dir).map(p => p.slug)).toEqual(['gamma']);
  });

  test('missing folder → []', () => {
    expect(readPortfolio(path.join(dir, 'nope'))).toEqual([]);
  });
});

describe('originUrl', () => {
  let dir;
  beforeEach(() => { dir = fs.mkdtempSync(path.join(os.tmpdir(), 'origin-')); });
  afterEach(() => fs.rmSync(dir, { recursive: true, force: true }));

  test('reads origin from .git/config', () => {
    makeCheckout(dir, 'git@github.com:example-org/alpha.git');
    expect(originUrl(dir)).toBe('git@github.com:example-org/alpha.git');
  });

  test('follows a .git file to a worktree common dir', () => {
    const main = path.join(dir, 'main');
    makeCheckout(main, 'https://github.com/example-org/alpha.git');
    const wtGit = path.join(main, '.git', 'worktrees', 'wt');
    fs.mkdirSync(wtGit, { recursive: true });
    fs.writeFileSync(path.join(wtGit, 'commondir'), '../..\n');
    const wt = path.join(dir, 'wt');
    fs.mkdirSync(wt);
    fs.writeFileSync(path.join(wt, '.git'), `gitdir: ${wtGit}\n`);
    expect(originUrl(wt)).toBe('https://github.com/example-org/alpha.git');
  });

  test('no repo or no origin → null', () => {
    expect(originUrl(dir)).toBeNull();
    fs.mkdirSync(path.join(dir, '.git'));
    fs.writeFileSync(path.join(dir, '.git', 'config'), '[core]\n\tbare = false\n');
    expect(originUrl(dir)).toBeNull();
  });
});

describe('scanWorkspace', () => {
  let ws;
  beforeEach(() => { ws = fs.mkdtempSync(path.join(os.tmpdir(), 'ws-')); });
  afterEach(() => fs.rmSync(ws, { recursive: true, force: true }));

  test('maps owner/name to checkouts, nested ones included, skipping hidden and dependency folders', () => {
    makeCheckout(path.join(ws, 'alpha', 'app'), 'git@github.com:example-org/alpha-app.git');
    makeCheckout(path.join(ws, 'alpha', 'app', 'web'), 'https://github.com/example-org/alpha-web.git');
    makeCheckout(path.join(ws, 'beta'), 'https://github.com/example-org/beta');
    makeCheckout(path.join(ws, 'beta', '.claude', 'worktrees', 'x'), 'https://github.com/example-org/hidden');
    makeCheckout(path.join(ws, 'beta', 'node_modules', 'dep'), 'https://github.com/example-org/dep');
    makeCheckout(path.join(ws, 'a', 'b', 'c', 'd', 'e'), 'https://github.com/example-org/too-deep');
    expect(scanWorkspace(ws)).toEqual({
      'example-org/alpha-app': path.join(ws, 'alpha', 'app'),
      'example-org/alpha-web': path.join(ws, 'alpha', 'app', 'web'),
      'example-org/beta': path.join(ws, 'beta'),
    });
  });

  test('keeps the shallowest checkout of a repo', () => {
    makeCheckout(path.join(ws, 'x', 'copy'), 'https://github.com/example-org/alpha');
    makeCheckout(path.join(ws, 'alpha'), 'https://github.com/example-org/alpha');
    expect(scanWorkspace(ws)['example-org/alpha']).toBe(path.join(ws, 'alpha'));
  });
});

describe('projectRoot', () => {
  let ws;
  beforeEach(() => { ws = fs.mkdtempSync(path.join(os.tmpdir(), 'root-')); });
  afterEach(() => fs.rmSync(ws, { recursive: true, force: true }));

  test('<workspace>/<slug> when it holds every checkout', () => {
    fs.mkdirSync(path.join(ws, 'alpha', 'app'), { recursive: true });
    expect(projectRoot('alpha', [path.join(ws, 'alpha', 'app')], ws)).toBe(path.join(ws, 'alpha'));
  });

  test('deepest common folder otherwise', () => {
    const a = path.join(ws, 'group', 'one');
    const b = path.join(ws, 'group', 'two');
    expect(projectRoot('beta', [a, b], ws)).toBe(path.join(ws, 'group'));
    expect(projectRoot('beta', [a], ws)).toBe(a);
  });

  test('never the workspace itself', () => {
    expect(projectRoot('gamma', [path.join(ws, 'one'), path.join(ws, 'two')], ws)).toBeNull();
    fs.mkdirSync(path.join(ws, 'gamma'));
    expect(projectRoot('gamma', [path.join(ws, 'one'), path.join(ws, 'two')], ws)).toBe(path.join(ws, 'gamma'));
  });

  test('no checkouts: <workspace>/<slug> if it exists, else null', () => {
    expect(projectRoot('delta', [], ws)).toBeNull();
    fs.mkdirSync(path.join(ws, 'delta'));
    expect(projectRoot('delta', [], ws)).toBe(path.join(ws, 'delta'));
  });
});

describe('resolveProjects / mergeProjects / importProjects', () => {
  let tmp, ws, portfolio;
  beforeEach(() => {
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'import-'));
    ws = path.join(tmp, 'ws');
    portfolio = path.join(tmp, 'specs', 'portfolio');
    makeCheckout(path.join(ws, 'alpha', 'app'), 'git@github.com:example-org/alpha-app.git');
    makeCheckout(path.join(ws, 'alpha', 'infra'), 'git@github.com:example-org/alpha-infra.git');
    writeProject(portfolio, 'alpha.md', 'slug: alpha\ntitle: Alpha\nrepos:\n  - github.com/example-org/alpha-app\n  - github.com/example-org/alpha-infra\n  - github.com/example-org/alpha-docs');
    writeProject(portfolio, 'beta.md', 'slug: beta\ntitle: Beta\nrepos:\n  - github.com/example-org/beta');
  });
  afterEach(() => fs.rmSync(tmp, { recursive: true, force: true }));

  test('matches repos to checkouts and flags missing ones', () => {
    const [alpha, beta] = importProjects({ portfolioDir: path.join(tmp, 'specs'), workspaceRoot: ws, existing: [] });
    expect(alpha.root).toBe(path.join(ws, 'alpha'));
    expect(alpha.repos).toEqual([
      { repo: 'example-org/alpha-app', path: path.join(ws, 'alpha', 'app') },
      { repo: 'example-org/alpha-infra', path: path.join(ws, 'alpha', 'infra') },
      { repo: 'example-org/alpha-docs', path: null },
    ]);
    expect(beta.root).toBeNull();
    expect(beta.repos).toEqual([{ repo: 'example-org/beta', path: null }]);
  });

  test('re-import keeps a pinned folder and drops projects no longer in the portfolio', () => {
    const existing = [
      { slug: 'alpha', title: 'Old', repos: [], root: '/pinned/alpha', rootPinned: true },
      { slug: 'gone', title: 'Gone', repos: [], root: '/x' },
    ];
    const merged = importProjects({ portfolioDir: portfolio, workspaceRoot: ws, existing });
    expect(merged.map(p => p.slug)).toEqual(['alpha', 'beta']);
    expect(merged[0]).toMatchObject({ title: 'Alpha', root: '/pinned/alpha', rootPinned: true });
  });

  test('a folder with no project files is refused, not treated as an empty portfolio', () => {
    const repo = path.join(tmp, 'just-a-repo');
    makeCheckout(repo, 'git@github.com:example-org/solo.git');
    expect(() => importProjects({ portfolioDir: repo, workspaceRoot: ws, existing: [{ slug: 'alpha', title: 'A', repos: [] }] }))
      .toThrow(/No project files found/);
  });

  test('re-import keeps folder projects that are not in the portfolio', () => {
    const existing = [
      { slug: 'solo', title: 'Solo', repos: [], root: '/x/solo', source: 'folder' },
      { slug: 'beta', title: 'Beta folder', repos: [], root: '/x/beta', source: 'folder' },
    ];
    const merged = importProjects({ portfolioDir: portfolio, workspaceRoot: ws, existing });
    expect(merged.map(p => p.slug)).toEqual(['alpha', 'beta', 'solo']);
    expect(merged[1].title).toBe('Beta');   // the portfolio wins on a shared slug
  });

  test('mergeProjects without existing projects returns the import', () => {
    const imported = resolveProjects([{ slug: 'z', title: 'Z', repos: [] }], {}, ws);
    expect(mergeProjects(undefined, imported)).toEqual(imported);
  });
});

describe('projectFromFolder / addFolderProject', () => {
  let tmp;
  beforeEach(() => { tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'folder-project-')); });
  afterEach(() => fs.rmSync(tmp, { recursive: true, force: true }));

  test('takes title, phase and health from RELEASE.md and finds its checkouts', () => {
    const dir = path.join(tmp, 'Solo App');
    makeCheckout(dir, 'git@github.com:example-org/solo-app.git');
    makeCheckout(path.join(dir, 'tools', 'cli'), 'https://github.com/example-org/solo-cli.git');
    fs.writeFileSync(path.join(dir, 'RELEASE.md'), '---\nproject: Solo\nrelease: v1 beta\nphase: build\nhealth: amber\n---\n');
    expect(projectFromFolder(dir)).toEqual({
      slug: 'solo-app', title: 'Solo', oneLiner: 'v1 beta', phase: 'build', health: 'amber', oss: '',
      repos: [
        { repo: 'example-org/solo-app', path: dir },
        { repo: 'example-org/solo-cli', path: path.join(dir, 'tools', 'cli') },
      ],
      root: dir, source: 'folder',
    });
  });

  test('falls back to PRODUCT.md, then the folder name', () => {
    const a = path.join(tmp, 'a'); fs.mkdirSync(a);
    fs.writeFileSync(path.join(a, 'PRODUCT.md'), '---\nproduct: Product A\n---\n');
    expect(projectFromFolder(a).title).toBe('Product A');
    const b = path.join(tmp, 'plain'); fs.mkdirSync(b);
    expect(projectFromFolder(b)).toMatchObject({ slug: 'plain', title: 'plain', repos: [], phase: '' });
  });

  test('addFolderProject appends, or replaces a project with the same slug', () => {
    const dir = path.join(tmp, 'solo'); fs.mkdirSync(dir);
    const existing = [{ slug: 'alpha', title: 'A', repos: [] }, { slug: 'solo', title: 'Old', repos: [] }];
    const { project, projects } = addFolderProject(existing, dir);
    expect(project.slug).toBe('solo');
    expect(projects.map(p => p.slug)).toEqual(['alpha', 'solo']);
    expect(projects[1].source).toBe('folder');
  });
});

describe('issue boards', () => {
  test('normalizeBoardUrl keeps http(s) addresses only', () => {
    expect(normalizeBoardUrl(' https://github.com/orgs/example-org/projects/1 ')).toBe('https://github.com/orgs/example-org/projects/1');
    expect(normalizeBoardUrl('http://127.0.0.1:8080/board')).toBe('http://127.0.0.1:8080/board');
    for (const bad of ['', '   ', 'not a url', 'file:///etc/passwd', 'javascript:alert(1)', 'teamaicoder://action', 42, null]) {
      expect(normalizeBoardUrl(bad)).toBeNull();
    }
    expect(normalizeBoardUrl(`https://example.com/${'a'.repeat(BOARD_URL_MAX)}`)).toBeNull();
  });

  test('isGitHubProjectUrl: org, user and repo projects', () => {
    expect(isGitHubProjectUrl('https://github.com/orgs/example-org/projects/1')).toBe(true);
    expect(isGitHubProjectUrl('https://github.com/orgs/example-org/projects/1/views/2?filterQuery=')).toBe(true);
    expect(isGitHubProjectUrl('https://github.com/users/someone/projects/12')).toBe(true);
    expect(isGitHubProjectUrl('https://github.com/example-org/example-repo/projects')).toBe(true);
    expect(isGitHubProjectUrl('https://github.com/orgs/example-org/projects')).toBe(false);
    expect(isGitHubProjectUrl('https://github.com/example-org/example-repo/issues')).toBe(false);
    expect(isGitHubProjectUrl('https://github.example.com/orgs/x/projects/1')).toBe(false);
    expect(isGitHubProjectUrl('http://github.com/orgs/x/projects/1')).toBe(false);
  });

  test('normalizeIssueBoards keeps valid boards per project and app', () => {
    expect(normalizeIssueBoards({
      alpha: { web: 'https://github.com/orgs/example-org/projects/1', api: 'file:///x', '': 'https://a.example/' },
      beta: { cli: 'nope' },
      gamma: 'https://github.com/',
      '': { x: 'https://a.example/' },
    })).toEqual({ alpha: { web: 'https://github.com/orgs/example-org/projects/1' } });
    for (const v of [null, [], 'x', 3]) expect(normalizeIssueBoards(v)).toEqual({});
  });

  test('normalizeIssuesApp keeps one app name per project', () => {
    expect(normalizeIssuesApp({ alpha: 'web', beta: 3, gamma: '', delta: 'x'.repeat(201) })).toEqual({ alpha: 'web' });
    expect(normalizeIssuesApp(null)).toEqual({});
  });

  test('loadPrefs reads issue boards and the chosen app, and defaults them', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'prefs-issues-'));
    try {
      const file = path.join(dir, 'prefs.json');
      expect(loadPrefs(file)).toMatchObject({ issueBoards: {}, issuesApp: {} });
      fs.writeFileSync(file, JSON.stringify({
        issueBoards: { alpha: { web: 'https://github.com/orgs/example-org/projects/1', bad: 'ftp://x' } },
        issuesApp: { alpha: 'web' },
      }));
      expect(loadPrefs(file)).toMatchObject({
        issueBoards: { alpha: { web: 'https://github.com/orgs/example-org/projects/1' } },
        issuesApp: { alpha: 'web' },
      });
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  test('a saved session can reopen on the Issues section', () => {
    expect(normalizeSession({ version: 1, activeSection: 'issues', sections: {} }).activeSection).toBe('issues');
  });
});

describe('sectionStartFolders', () => {
  let tmp;
  beforeEach(() => { tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sections-')); });
  afterEach(() => fs.rmSync(tmp, { recursive: true, force: true }));

  test('each section opens at its first conventional folder that exists, else the project folder', () => {
    for (const d of ['research', 'mockups', 'diagrams', 'specs', 'marketing']) fs.mkdirSync(path.join(tmp, d));
    fs.writeFileSync(path.join(tmp, 'tests'), 'a file, not a folder');
    expect(sectionStartFolders(tmp)).toEqual({
      ideas: path.join(tmp, 'research'),
      design: path.join(tmp, 'mockups'),
      plan: path.join(tmp, 'specs'),
      test: tmp,
      deploy: tmp,
      operate: tmp,
      promote: path.join(tmp, 'marketing'),
    });
  });

  test('covers every section with a folder, and none without a project folder', () => {
    expect(Object.keys(SECTION_FOLDER_CONVENTION).sort()).toEqual(['deploy', 'design', 'ideas', 'operate', 'plan', 'promote', 'test']);
    expect(Object.values(sectionStartFolders(null)).every(v => v === null)).toBe(true);
  });
});

describe('apps: parseAppsFile', () => {
  test('reads named apps with their paths', () => {
    const text = JSON.stringify({ apps: [{ name: 'Web', paths: ['web'] }, { name: 'API', paths: ['services/api', '../shared'] }], other: 1 });
    expect(parseAppsFile(text)).toEqual({
      apps: [{ name: 'Web', paths: ['web'] }, { name: 'API', paths: ['services/api', '../shared'] }],
      errors: [],
    });
  });

  test('refuses text that is not an object with an apps list', () => {
    expect(parseAppsFile('{nope').errors[0]).toMatch(/not valid JSON/);
    expect(parseAppsFile('[]').errors[0]).toMatch(/must be a JSON object/);
    expect(parseAppsFile('{}').errors[0]).toMatch(/no "apps" list/);
    expect(parseAppsFile('{"apps": {}}').errors[0]).toMatch(/must be a list/);
    for (const t of ['{nope', '[]', '{}', '{"apps": {}}']) expect(parseAppsFile(t).apps).toEqual([]);
  });

  test('drops invalid apps with a reason and keeps the rest', () => {
    const text = JSON.stringify({ apps: [
      'web',
      { paths: ['x'] },
      { name: 'A'.repeat(81), paths: ['x'] },
      { name: 'Web', paths: [] },
      { name: ' Web ', paths: ['web', 'web', 3, ''] },
      { name: 'web', paths: ['other'] },
    ] });
    const { apps, errors } = parseAppsFile(text);
    expect(apps).toEqual([{ name: 'Web', paths: ['web'] }]);
    expect(errors).toEqual([
      'App 1 is not an object.',
      'App 2 has no "name".',
      'App 3: "name" is longer than 80 characters.',
      'App "Web" has no "paths" list.',
      'App "Web" has a path that isn\'t a non-empty string.',
      'App "Web" has a path that isn\'t a non-empty string.',
      'App "web" is declared twice.',
    ]);
  });
});

describe('apps: paths', () => {
  const root = path.join(path.sep, 'w', 'proj');
  test('resolveAppPath: relative to the project folder, ~ and absolute', () => {
    expect(resolveAppPath('web', root)).toBe(path.join(root, 'web'));
    expect(resolveAppPath('.', root)).toBe(root);
    expect(resolveAppPath('../shared', root)).toBe(path.join(path.sep, 'w', 'shared'));
    expect(resolveAppPath('~/code/x', root, '/home/me')).toBe(path.join('/home/me', 'code', 'x'));
    expect(resolveAppPath('~', root, '/home/me')).toBe('/home/me');
    expect(resolveAppPath('/abs/x', root)).toBe('/abs/x');
  });

  test('appPathSpec: relative inside or beside the folder, absolute further away', () => {
    expect(appPathSpec(root, root)).toBe('.');
    expect(appPathSpec(path.join(root, 'a', 'b'), root)).toBe('a/b');
    expect(appPathSpec(path.join(path.sep, 'w', 'shared'), root)).toBe('../shared');
    expect(appPathSpec(path.join(path.sep, 'elsewhere', 'x'), root)).toBe(path.join(path.sep, 'elsewhere', 'x'));
  });
});

describe('apps: defaults, load and create', () => {
  let tmp;
  beforeEach(() => { tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'apps-')); });
  afterEach(() => fs.rmSync(tmp, { recursive: true, force: true }));

  const project = () => {
    fs.mkdirSync(path.join(tmp, 'web-app'));
    return { slug: 'p', root: tmp, repos: [
      { repo: 'example-org/web-app', path: path.join(tmp, 'web-app') },
      { repo: 'example-org/docs', path: null },
    ] };
  };

  test('defaultApps: one app per repo; a folder with no repos is one app', () => {
    expect(defaultApps(project())).toEqual([
      { name: 'web-app', paths: ['web-app'] },
      { name: 'docs', paths: [], repo: 'example-org/docs' },
    ]);
    expect(defaultApps({ root: tmp, repos: [] })).toEqual([{ name: path.basename(tmp), paths: ['.'] }]);
  });

  test('resolveApps marks paths that are not folders', () => {
    fs.writeFileSync(path.join(tmp, 'file.txt'), 'x');
    fs.mkdirSync(path.join(tmp, 'web'));
    expect(resolveApps([{ name: 'A', paths: ['web', 'file.txt', 'gone'] }], tmp)[0].paths).toEqual([
      { spec: 'web', path: path.join(tmp, 'web'), exists: true },
      { spec: 'file.txt', path: path.join(tmp, 'file.txt'), exists: false },
      { spec: 'gone', path: path.join(tmp, 'gone'), exists: false },
    ]);
  });

  test('loadProjectApps: the default with no file', () => {
    const r = loadProjectApps(project());
    expect(r).toMatchObject({ source: 'default', file: path.join(tmp, APPS_FILE), errors: [] });
    expect(r.apps.map(a => a.name)).toEqual(['web-app', 'docs']);
    expect(loadProjectApps({ slug: 'x', root: null, repos: [] })).toEqual({ source: 'default', file: null, apps: [], errors: [] });
  });

  test('loadProjectApps: apps from teamaicoder.json, a monorepo slice beside a whole repo', () => {
    const p = project();
    fs.mkdirSync(path.join(tmp, 'mono', 'packages', 'site'), { recursive: true });
    fs.writeFileSync(path.join(tmp, APPS_FILE), JSON.stringify({ apps: [
      { name: 'Site', paths: ['mono/packages/site', 'web-app'] },
      { name: 'Bad', paths: [7] },
    ] }));
    const r = loadProjectApps(p);
    expect(r.source).toBe('file');
    expect(r.apps).toEqual([{ name: 'Site', paths: [
      { spec: 'mono/packages/site', path: path.join(tmp, 'mono', 'packages', 'site'), exists: true },
      { spec: 'web-app', path: path.join(tmp, 'web-app'), exists: true },
    ] }]);
    expect(r.errors).toEqual(['App "Bad" has a path that isn\'t a non-empty string.']);
  });

  test('loadProjectApps: a file with no usable apps falls back to the default, with the reason', () => {
    const p = project();
    fs.writeFileSync(path.join(tmp, APPS_FILE), '{"apps": [');
    const r = loadProjectApps(p);
    expect(r.source).toBe('default');
    expect(r.apps.map(a => a.name)).toEqual(['web-app', 'docs']);
    expect(r.errors[0]).toMatch(/not valid JSON/);
    fs.writeFileSync(path.join(tmp, APPS_FILE), '{"apps": []}');
    expect(loadProjectApps(p).errors).toEqual([`${APPS_FILE} declares no apps.`]);
  });

  test('loadProjectApps: refuses an oversized file', () => {
    const p = project();
    fs.writeFileSync(path.join(tmp, APPS_FILE), ' '.repeat(300 * 1024));
    const r = loadProjectApps(p);
    expect(r.source).toBe('default');
    expect(r.errors[0]).toMatch(/larger than 256 KB/);
  });

  test('createAppsFile writes the default apps that have a folder, and never overwrites', () => {
    const p = project();
    const file = createAppsFile(p);
    expect(file).toBe(path.join(tmp, APPS_FILE));
    expect(JSON.parse(fs.readFileSync(file, 'utf8'))).toEqual({ apps: [{ name: 'web-app', paths: ['web-app'] }] });
    expect(loadProjectApps(p).source).toBe('file');
    fs.writeFileSync(file, '{"apps": [{"name": "Mine", "paths": ["."]}]}');
    expect(() => createAppsFile(p)).toThrow(expect.objectContaining({ code: 'EEXIST' }));
    expect(fs.readFileSync(file, 'utf8')).toContain('Mine');
    expect(() => createAppsFile({ slug: 'x', root: null })).toThrow(/no folder/);
  });
});

describe('loadPrefs projects', () => {
  test('keeps project fields and drops malformed projects', () => {
    const p = path.join(os.tmpdir(), `prefs-projects-${Date.now()}.json`);
    fs.writeFileSync(p, JSON.stringify({
      projects: [{ slug: 'alpha', title: 'Alpha', repos: [] }, null, { title: 'no slug' }],
      activeProject: 'alpha', portfolioDir: '/specs', workspaceRoot: '/ws',
    }));
    const prefs = loadPrefs(p);
    fs.unlinkSync(p);
    expect(prefs.projects).toEqual([{ slug: 'alpha', title: 'Alpha', repos: [] }]);
    expect(prefs.activeProject).toBe('alpha');
    expect(prefs.portfolioDir).toBe('/specs');
    expect(prefs.workspaceRoot).toBe('/ws');
  });
});

// ── Session (renderer/session.js) ─────────────────────────────────────────────

describe('session: serializeTab / serializeTabs', () => {
  test('saves each tab type with what it needs to reopen', () => {
    expect(serializeTab({ id: 'a', type: 'file', path: '/p/a.md', content: 'x' })).toEqual({ type: 'file', path: '/p/a.md' });
    expect(serializeTab({ type: 'terminal', cwd: '/p', ptyId: '3' })).toEqual({ type: 'terminal', cwd: '/p', claude: false, ptyId: '3' });
    expect(serializeTab({ type: 'browser', url: 'https://x.test/a', viewId: '1' })).toEqual({ type: 'browser', url: 'https://x.test/a' });
    expect(serializeTab({ type: 'split', cwd: '/p', url: 'file:///p/i.html', ptyId: '4', viewId: '2' }))
      .toEqual({ type: 'split', cwd: '/p', url: 'file:///p/i.html', claude: false, ptyId: '4' });
  });

  test('skips tabs that cannot be reopened and unsafe URLs', () => {
    expect(serializeTab({ type: 'terminal' })).toBeNull();
    expect(serializeTab({ type: 'file' })).toBeNull();
    expect(serializeTab({ type: 'mystery' })).toBeNull();
    expect(serializeTab(null)).toBeNull();
    expect(serializeTab({ type: 'browser', url: 'javascript:alert(1)' })).toEqual({ type: 'browser', url: '' });
  });

  test('records the active tab as an index among saved tabs', () => {
    const tabs = [
      { id: 'x', type: 'mystery' },
      { id: 'f', type: 'file', path: '/a' },
      { id: 'b', type: 'browser', url: '' },
    ];
    expect(serializeTabs(tabs, 'b')).toEqual({ tabs: [{ type: 'file', path: '/a' }, { type: 'browser', url: '' }], active: 1 });
    expect(serializeTabs(tabs, 'x').active).toBeNull();
    expect(serializeTabs(undefined, null)).toEqual({ tabs: [], active: null });
  });
});

describe('session: normalizeSession', () => {
  test('an empty or malformed session has every section, empty, with Build active', () => {
    for (const raw of [null, undefined, 'x', 42, { sections: 'nope' }]) {
      const s = normalizeSession(raw);
      expect(s.activeSection).toBe('build');
      expect(Object.keys(s.sections).sort()).toEqual(['build', 'deploy', 'design', 'ideas', 'operate', 'plan', 'promote', 'test']);
      for (const sec of Object.values(s.sections)) expect(sec).toEqual({ tabs: [], active: null });
    }
  });

  test('drops runtime ptyIds, bad entries and terminal tabs outside Build', () => {
    const s = normalizeSession({
      activeSection: 'plan',
      sections: {
        build: { tabs: [{ type: 'terminal', cwd: '/p', claude: true, ptyId: '9' }, { type: 'file' }, 7], active: 0 },
        plan: { tabs: [{ type: 'terminal', cwd: '/p' }, { type: 'split', cwd: '/q', url: 'https://x.test/' }], active: 5 },
      },
    });
    expect(s.activeSection).toBe('plan');
    expect(s.sections.build).toEqual({ tabs: [{ type: 'terminal', cwd: '/p', claude: true }], active: 0 });
    expect(s.sections.plan).toEqual({ tabs: [{ type: 'split', cwd: '/q', url: 'https://x.test/', claude: false }], active: 0 });
  });

  test('an unknown active section falls back to Build; Workbench is allowed', () => {
    expect(normalizeSession({ activeSection: 'nowhere' }).activeSection).toBe('build');
    expect(normalizeSession({ activeSection: 'workbench' }).activeSection).toBe('workbench');
  });
});

describe('session: claudeContinueKeys', () => {
  test('resumes claude only where one terminal in that folder was running it', () => {
    const s = normalizeSession({
      sections: {
        build: { tabs: [
          { type: 'terminal', cwd: '/a', claude: true },
          { type: 'terminal', cwd: '/b', claude: true },
          { type: 'terminal', cwd: '/c', claude: false },
        ] },
        ideas: { tabs: [{ type: 'split', cwd: '/b', claude: true }, { type: 'split', cwd: '/d', claude: true }] },
      },
    });
    expect([...claudeContinueKeys(s)].sort()).toEqual(['build:0', 'ideas:1']);
  });

  test('empty session → no keys', () => {
    expect(claudeContinueKeys(normalizeSession(null)).size).toBe(0);
    expect(claudeContinueKeys(null).size).toBe(0);
  });
});

describe('session: applyPtyInfo', () => {
  test('refreshes cwd and claude from live terminals by ptyId', () => {
    const s = { sections: { build: { tabs: [
      { type: 'terminal', cwd: '/start', claude: false, ptyId: '1' },
      { type: 'terminal', cwd: '/other', claude: true, ptyId: '2' },
      { type: 'file', path: '/f' },
    ] } } };
    applyPtyInfo(s, { 1: { cwd: '/moved', claude: true }, 2: { cwd: null, claude: false } });
    expect(s.sections.build.tabs[0]).toMatchObject({ cwd: '/moved', claude: true });
    expect(s.sections.build.tabs[1]).toMatchObject({ cwd: '/other', claude: false });
    expect(s.sections.build.tabs[2]).toEqual({ type: 'file', path: '/f' });
  });
});

describe('session: isClaudeCommand / parseLsofCwd / restorableUrl', () => {
  test('recognises native and npm Claude Code installs', () => {
    expect(isClaudeCommand('claude')).toBe(true);
    expect(isClaudeCommand('/home/u/.local/bin/claude --resume')).toBe(true);
    expect(isClaudeCommand('node /usr/local/bin/claude')).toBe(true);
    expect(isClaudeCommand('node /usr/lib/node_modules/@anthropic-ai/claude-code/cli.js')).toBe(true);
    expect(isClaudeCommand('vim claude.md')).toBe(false);
    expect(isClaudeCommand('python3 x.py claude')).toBe(false);
    expect(isClaudeCommand('')).toBe(false);
    expect(isClaudeCommand(null)).toBe(false);
  });

  test('reads the cwd from lsof -Fn output', () => {
    expect(parseLsofCwd('p123\nfcwd\nn/some/dir\n')).toBe('/some/dir');
    expect(parseLsofCwd('')).toBeNull();
    expect(parseLsofCwd(undefined)).toBeNull();
  });

  test('keeps http(s) and file URLs only', () => {
    expect(restorableUrl('https://x.test/')).toBe('https://x.test/');
    expect(restorableUrl('file:///tmp/a.html')).toBe('file:///tmp/a.html');
    expect(restorableUrl('data:text/html,hi')).toBe('');
    expect(restorableUrl('')).toBe('');
    expect(restorableUrl(null)).toBe('');
  });
});

// ── Opening pages from terminals ──────────────────────────────────────────────

describe('previewOpenUrl / parseOpenRequest', () => {
  test('accepts http(s) and file URLs', () => {
    expect(previewOpenUrl('https://x.test/a')).toBe('https://x.test/a');
    expect(previewOpenUrl(' http://localhost:3000 ')).toBe('http://localhost:3000/');
    expect(previewOpenUrl('file:///tmp/a.html')).toBe('file:///tmp/a.html');
  });

  test('rejects other schemes and junk', () => {
    for (const u of ['javascript:alert(1)', 'data:text/html,x', 'ftp://x.test', 'not a url', '', null, 42]) {
      expect(previewOpenUrl(u)).toBeNull();
    }
  });

  test('parses one request line', () => {
    expect(parseOpenRequest('{"url":"https://x.test/","ptyId":"3"}')).toEqual({ url: 'https://x.test/', ptyId: '3' });
    expect(parseOpenRequest('{"url":"file:///a.html","ptyId":7}')).toEqual({ url: 'file:///a.html', ptyId: '7' });
    expect(parseOpenRequest('{"url":"https://x.test/"}')).toEqual({ url: 'https://x.test/', ptyId: null });
    expect(parseOpenRequest('{"url":"javascript:x"}')).toBeNull();
    expect(parseOpenRequest('not json')).toBeNull();
    expect(parseOpenRequest('null')).toBeNull();
  });
});

describe('teamai-open: normalizeOpenTarget', () => {
  test('passes URLs through and turns paths into file URLs', () => {
    expect(normalizeOpenTarget('https://x.test/a?b=1')).toBe('https://x.test/a?b=1');
    expect(normalizeOpenTarget('file:///tmp/a.html')).toBe('file:///tmp/a.html');
    expect(normalizeOpenTarget('/tmp/report.html')).toBe('file:///tmp/report.html');
    expect(normalizeOpenTarget('out/page.html', '/work/proj')).toBe('file:///work/proj/out/page.html');
    expect(normalizeOpenTarget('my file.html', '/w')).toBe('file:///w/my%20file.html');
  });

  test('reports failure when the app socket is missing (so it can fall back)', async () => {
    expect(await sendToApp(path.join(os.tmpdir(), `tac-missing-${process.pid}.sock`), { url: 'https://x.test/' })).toBe(false);
    expect(await sendToApp(undefined, { url: 'https://x.test/' })).toBe(false);
  });

  test('rejects other schemes and empty input', () => {
    expect(normalizeOpenTarget('javascript:alert(1)')).toBeNull();
    expect(normalizeOpenTarget('mailto:a@b.test')).toBeNull();
    expect(normalizeOpenTarget('')).toBeNull();
    expect(normalizeOpenTarget(undefined)).toBeNull();
  });
});

describe('ptySpawn env', () => {
  test('adds extra env to the inherited environment', () => {
    let opts;
    const fakePty = { spawn: (shell, args, o) => { opts = o; return { onData() {}, onExit() {} }; } };
    ptySpawn(fakePty, new Map(), 1, { cwd: os.tmpdir(), env: { BROWSER: '/x/teamai-open', TEAMAICODER_PTY_ID: '1' } }, () => {}, () => {});
    expect(opts.env.BROWSER).toBe('/x/teamai-open');
    expect(opts.env.TEAMAICODER_PTY_ID).toBe('1');
    expect(opts.env.PATH).toBe(process.env.PATH);
  });
});

describe('teamai-open: wrapper script', () => {
  const net = require('net');
  const { execFile } = require('child_process');
  const script = path.join(__dirname, '..', 'scripts', 'teamai-open');

  function listen(reply) {
    const sock = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'tac-sock-')), 's.sock');
    const got = [];
    const server = net.createServer(c => {
      let buf = '';
      c.on('data', d => {
        buf += d;
        if (buf.includes('\n')) { got.push(JSON.parse(buf.split('\n')[0])); c.end(JSON.stringify(reply) + '\n'); }
      });
    });
    return new Promise(r => server.listen(sock, () => r({ server, sock, got })));
  }

  const run = (args, env, cwd) => new Promise(r => {
    execFile(script, args, { env: { ...process.env, ...env }, cwd }, (err, stdout, stderr) => r({ code: err ? err.code : 0, stderr }));
  });

  test('sends the URL and terminal id to the app socket', async () => {
    const { server, sock, got } = await listen({ ok: true });
    try {
      const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tac-open-'));
      const res = await run(['page.html'], { TEAMAICODER_NODE: process.execPath, TEAMAICODER_SOCKET: sock, TEAMAICODER_PTY_ID: '5' }, tmp);
      expect(res.code).toBe(0);
      const expected = require('url').pathToFileURL(path.join(fs.realpathSync(tmp), 'page.html')).href;
      expect(got).toEqual([{ url: expected, ptyId: '5' }]);
    } finally {
      server.close();
    }
  });

  test('rejects unsupported schemes without contacting the app', async () => {
    const { server, sock, got } = await listen({ ok: true });
    try {
      const res = await run(['javascript:alert(1)'], { TEAMAICODER_NODE: process.execPath, TEAMAICODER_SOCKET: sock });
      expect(res.code).toBe(2);
      expect(res.stderr).toMatch(/not an http\(s\) URL or file/);
      expect(got).toEqual([]);
    } finally {
      server.close();
    }
  });
});

// ── Section home (status board) ───────────────────────────────────────────────

describe('normalizePageUrl', () => {
  test('turns paths and ~ into file URLs and keeps http(s)/file URLs', () => {
    expect(normalizePageUrl('/srv/board/index.html', '/home/u')).toBe('file:///srv/board/index.html');
    expect(normalizePageUrl('~/board/index.html', '/home/u')).toBe('file:///home/u/board/index.html');
    expect(normalizePageUrl('file://~/board/index.html', '/home/u')).toBe('file:///home/u/board/index.html');
    expect(normalizePageUrl('file:///a/b.html', '/home/u')).toBe('file:///a/b.html');
    expect(normalizePageUrl('https://board.example.com/', '/home/u')).toBe('https://board.example.com/');
  });

  test('rejects relative paths, other schemes and empty input', () => {
    for (const v of ['board.html', 'javascript:alert(1)', 'ftp://x.test/', '', '  ', null, 3]) {
      expect(normalizePageUrl(v, '/home/u')).toBeNull();
    }
  });
});

describe('normalizeSectionHome', () => {
  test('keeps known sections with a page or a project command', () => {
    const out = normalizeSectionHome({
      plan: { refresh: '  ./render all ', page: '~/b/index.html', projectRefresh: 'cd {root} && ./render', actionCommand: ' ./act ' },
      test: { projectRefresh: 'make status' },
      build: { page: '/x.html' },
      nowhere: { page: '/x.html' },
      deploy: { refresh: 'only a command' },
      ideas: 'nonsense',
    }, '/home/u');
    expect(out).toEqual({
      plan: { refresh: './render all', page: 'file:///home/u/b/index.html', projectRefresh: 'cd {root} && ./render', actionCommand: './act' },
      test: { refresh: null, page: null, projectRefresh: 'make status', actionCommand: null },
    });
  });

  test('malformed input → no boards', () => {
    expect(normalizeSectionHome(null)).toEqual({});
    expect(normalizeSectionHome('x')).toEqual({});
  });
});

describe('parseRenderedPage', () => {
  test('takes the page from a "wrote" line, ignoring trailing notes', () => {
    expect(parseRenderedPage('wrote /srv/board/projects/alpha.html (Alpha, portfolio, 0 TODO file(s))', '/h'))
      .toBe('file:///srv/board/projects/alpha.html');
  });

  test('prefers the last "wrote" line over other mentions', () => {
    const out = 'reading /srv/old.html\nwrote /srv/a.html\nwrote /srv/b.html\ndone, see /srv/other.html';
    expect(parseRenderedPage(out, '/h')).toBe('file:///srv/b.html');
  });

  test('falls back to the last page-looking token on any line', () => {
    expect(parseRenderedPage('Rendered.\nOpen ~/out/status.html.\n', '/h')).toBe('file:///h/out/status.html');
    expect(parseRenderedPage('served at http://localhost:8080/board\n', '/h')).toBe('http://localhost:8080/board');
    expect(parseRenderedPage('see "file:///srv/x.htm"', '/h')).toBe('file:///srv/x.htm');
  });

  test('null when nothing names a page', () => {
    expect(parseRenderedPage('all good\n', '/h')).toBeNull();
    expect(parseRenderedPage('wrote report.html', '/h')).toBeNull();
    expect(parseRenderedPage('', '/h')).toBeNull();
    expect(parseRenderedPage(undefined, '/h')).toBeNull();
  });
});

describe('fillProjectCommand / shellQuote / outputTail', () => {
  test('fills {root} shell-quoted, every occurrence', () => {
    expect(fillProjectCommand('cd {root} && render {root}', '/w/my proj')).toBe("cd '/w/my proj' && render '/w/my proj'");
    expect(shellQuote("it's")).toBe("'it'\\''s'");
    expect(fillProjectCommand('make status', '/w')).toBe('make status');
  });

  test('a quoted root survives the shell', () => {
    const { execFileSync } = require('child_process');
    const root = "/tmp/a b/it's";
    expect(execFileSync('/bin/sh', ['-c', fillProjectCommand('printf %s {root}', root)], { encoding: 'utf8' })).toBe(root);
  });

  test('keeps the last lines of error output', () => {
    expect(outputTail('a\nb\n\nc\nd\ne\nf\ng\nh\n')).toBe('c\nd\ne\nf\ng\nh');
    expect(outputTail('')).toBe('');
    expect(outputTail('x'.repeat(2000)).length).toBe(800);
  });
});

describe('board actions: teamaicoder:// links', () => {
  const terminal = (project, prompt) =>
    `teamaicoder://terminal?project=${encodeURIComponent(project)}${prompt == null ? '' : `&prompt=${encodeURIComponent(prompt)}`}`;
  const action = payload => `teamaicoder://action?payload=${encodeURIComponent(payload)}`;

  test('isAppUrl recognises only teamaicoder://', () => {
    expect(isAppUrl('teamaicoder://terminal?project=a')).toBe(true);
    expect(isAppUrl(' TeamAICoder://action')).toBe(true);
    expect(isAppUrl('https://example.com/teamaicoder://x')).toBe(false);
    expect(isAppUrl('teamaicoder:terminal')).toBe(false);
    expect(isAppUrl(null)).toBe(false);
  });

  test('parseAppUrl: terminal links', () => {
    expect(parseAppUrl(terminal('alpha', 'Fix the bug'))).toEqual({ ok: true, kind: 'terminal', project: 'alpha', prompt: 'Fix the bug' });
    expect(parseAppUrl(terminal('alpha'))).toEqual({ ok: true, kind: 'terminal', project: 'alpha', prompt: '' });
    // Form encoding (+ for spaces) decodes too
    expect(parseAppUrl('teamaicoder://terminal?project=alpha&prompt=two+words').prompt).toBe('two words');
    expect(parseAppUrl('teamaicoder://terminal?prompt=x')).toMatchObject({ ok: false });
    expect(parseAppUrl(terminal('../etc', 'x'))).toMatchObject({ ok: false });
    expect(parseAppUrl(terminal('a b', 'x'))).toMatchObject({ ok: false });
  });

  test('parseAppUrl: action links', () => {
    expect(parseAppUrl(action('{"id":"Q1","answer":"yes"}'))).toEqual({
      ok: true, kind: 'action', payload: { id: 'Q1', answer: 'yes' }, json: '{"id":"Q1","answer":"yes"}',
    });
    expect(parseAppUrl('teamaicoder://action')).toMatchObject({ ok: false, error: expect.stringMatching(/no payload/) });
    expect(parseAppUrl(action('not json'))).toMatchObject({ ok: false, error: expect.stringMatching(/not valid JSON/) });
    expect(parseAppUrl(action('[1,2]'))).toMatchObject({ ok: false, error: expect.stringMatching(/JSON object/) });
    expect(parseAppUrl(action('"text"'))).toMatchObject({ ok: false });
  });

  test('parseAppUrl: other links', () => {
    expect(parseAppUrl('https://example.com')).toBeNull();
    expect(parseAppUrl('teamaicoder://delete-everything')).toMatchObject({ ok: false, error: expect.stringMatching(/Unknown/) });
  });

  test('parseActionPayload caps the payload at 64 KB', () => {
    const big = JSON.stringify({ x: 'a'.repeat(ACTION_PAYLOAD_MAX_BYTES) });
    expect(parseActionPayload(big)).toMatchObject({ ok: false, error: expect.stringMatching(/64 KB/) });
    expect(parseActionPayload(JSON.stringify({ x: 'a'.repeat(1000) })).ok).toBe(true);
  });

  test('cleanPrompt strips control characters and caps the length', () => {
    expect(cleanPrompt('line one\nline two\r\n\tend\u0007')).toBe('line one line two end');
    expect(cleanPrompt('  \u001b[31mred  ')).toBe('[31mred');
    expect(cleanPrompt(null)).toBe('');
    expect(cleanPrompt('x'.repeat(5000))).toHaveLength(PROMPT_MAX_CHARS);
  });

  test('claudeCommand quotes the prompt as one shell argument', () => {
    expect(claudeCommand('')).toBe('claude');
    expect(claudeCommand('  \n ')).toBe('claude');
    expect(claudeCommand('fix it')).toBe("claude 'fix it'");
    expect(claudeCommand("it's $HOME; `rm -rf /` \"q\"")).toBe("claude 'it'\\''s $HOME; `rm -rf /` \"q\"'");
    expect(claudeCommand('a\nb')).toBe("claude 'a b'");
  });

  test('claudeCommand output is one argument to a real shell', () => {
    const { execFileSync } = require('child_process');
    const prompt = "it's $HOME; `echo no` \"q\" \\ $(echo no) * ?";
    const cmd = claudeCommand(prompt).replace(/^claude /, 'printf "%s|" ');
    expect(execFileSync('/bin/sh', ['-c', cmd], { encoding: 'utf8' })).toBe(`${prompt}|`);
  });

  test('validateTerminalRequest / actionFollowup', () => {
    expect(validateTerminalRequest({ project: 'alpha', prompt: 'go' })).toEqual({ ok: true, project: 'alpha', prompt: 'go' });
    expect(validateTerminalRequest({ project: '' })).toMatchObject({ ok: false });
    expect(validateTerminalRequest(null)).toMatchObject({ ok: false });
    expect(actionFollowup({ id: 1 })).toBeNull();
    expect(actionFollowup({ followup: { project: 'alpha', prompt: 'next\nstep' } })).toEqual({ ok: true, project: 'alpha', prompt: 'next step' });
    expect(actionFollowup({ followup: 'alpha' })).toMatchObject({ ok: false });
    expect(actionFollowup({ followup: { prompt: 'x' } })).toMatchObject({ ok: false });
  });

  test('lastLine is the last non-empty output line', () => {
    expect(lastLine('working\nSaved answer\n\n')).toBe('Saved answer');
    expect(lastLine('')).toBe('');
    expect(lastLine('x'.repeat(500))).toHaveLength(200);
  });

  test('addInAppMarker / stripInAppMarker', () => {
    expect(addInAppMarker('file:///b/board.html')).toBe('file:///b/board.html?in=teamaicoder');
    expect(addInAppMarker('file:///b/board.html?v=2#q')).toBe('file:///b/board.html?v=2&in=teamaicoder#q');
    expect(addInAppMarker('file:///b/board.html?in=teamaicoder')).toBe('file:///b/board.html?in=teamaicoder');
    expect(addInAppMarker('https://example.com/')).toBe('https://example.com/');
    expect(addInAppMarker('not a url')).toBe('not a url');

    expect(stripInAppMarker('file:///b/board.html?in=teamaicoder')).toBe('file:///b/board.html');
    expect(stripInAppMarker('file:///b/board.html?v=2&in=teamaicoder#q')).toBe('file:///b/board.html?v=2#q');
    expect(stripInAppMarker('file:///b/board.html?in=other')).toBe('file:///b/board.html?in=other');
    expect(stripInAppMarker('https://example.com/?in=teamaicoder')).toBe('https://example.com/?in=teamaicoder');
    for (const url of ['file:///b/a.html', 'file:///b/a%20b.html?x=1#h']) {
      expect(stripInAppMarker(addInAppMarker(url))).toBe(url);
    }
  });
});
